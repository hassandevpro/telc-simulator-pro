import { NextResponse } from "next/server";
import { requestLocale } from "@/i18n/config";
import { pricing } from "@/i18n/messages/pricing";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { paymentRateLimit } from "@/lib/payments/rate-limit";
import { db } from "@/lib/db";
import { openOrder, parseExamDate, sellablePack } from "@/lib/orders";
import {
  CAMERPAY_PAYMENT_METHOD,
  initiateCamerPayPayment,
  normalizeCameroonMsisdn,
} from "@/lib/payments/camerpay";

/**
 * Ouvre un paiement CamerPay (passerelle camerounaise, Mobile Money) en francs
 * CFA et renvoie le lien de règlement.
 *
 * CETTE ROUTE N'ACTIVE RIEN. Elle crée une trace `Payment` PENDING et parle à
 * CamerPay ; la commande n'est validée (et l'accès ouvert) que par le webhook,
 * après vérification de signature ET relecture serveur. Le retour navigateur
 * n'est qu'un affichage.
 */

const schema = z.object({
  packId: z.string().max(40),
  examDate: z.string().max(10).optional(),
  // Numéro du payeur. Facultatif : à défaut on retombe sur User.phone.
  phone: z.string().min(6).max(25).optional(),
});

/**
 * Fenêtre pendant laquelle une tentative INABOUTIE est réutilisée plutôt que
 * dupliquée. C'est ce qui rend notre `merchant_invoice_id` stable au travers
 * d'un retry réseau : si l'appel à CamerPay a échoué (timeout, 5xx), le
 * Payment est resté PENDING et sans `providerTxId` — CamerPay n'a donc jamais
 * pris connaissance de cette facture, et la rejouer sous le MÊME identifiant
 * est à la fois sûr et souhaitable. Dès que CamerPay a répondu (providerTxId
 * renseigné), une nouvelle demande ouvre une nouvelle facture.
 */
const RETRY_WINDOW_MS = 10 * 60_000;

export async function POST(request: Request) {
  const locale = requestLocale(request);
  const t = pricing[locale].api;
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.email) {
    return NextResponse.json({ error: t.notSignedIn }, { status: 401 });
  }
  const limited = await paymentRateLimit(user.id, t.tooMany);
  if (limited) return limited;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: t.invalidData }, { status: 400 });
  }
  // ── Pack et montant : décidés ICI, jamais lus depuis la requête ────────
  const pack = await sellablePack(parsed.data.packId);
  if (!pack) {
    return NextResponse.json({ error: t.invalidPlan }, { status: 400 });
  }
  const amount = pack.priceXaf;
  // Étiquette du paiement dans l'historique des prestataires.
  const plan = pack.tier === "reussite" ? ("PREMIUM" as const) : ("STUDENT" as const);

  // ── Numéro du payeur : proposé par le client, VALIDÉ par le serveur ────
  // La valeur envoyée à CamerPay est celle qui sort de la normalisation, pas
  // la chaîne brute du navigateur.
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { phone: true, name: true },
  });
  if (!account) {
    return NextResponse.json({ error: t.notSignedIn }, { status: 401 });
  }
  const customerPhone = normalizeCameroonMsisdn(parsed.data.phone ?? account.phone);
  if (!customerPhone) {
    return NextResponse.json(
      { error: t.invalidPhone },
      { status: 400 },
    );
  }

  // Compte créé avec Google : pas encore de numéro. On garde celui du
  // paiement, sans jamais remplacer un numéro déjà enregistré.
  if (!account.phone) {
    await db.user
      .updateMany({ where: { id: user.id, phone: null }, data: { phone: customerPhone } })
      .catch((cause: unknown) => console.error("[payments/camerpay] téléphone non enregistré", cause));
  }

  const origin = new URL(request.url).origin;

  try {
    const order = await openOrder({
      userId: user.id,
      pack,
      paymentMethod: "camerpay",
      examDate: parseExamDate(parsed.data.examDate),
    });
    // Réutilise une tentative inaboutie (cf. RETRY_WINDOW_MS) — sinon
    // nouvelle facture. `providerRef` EST le merchant_invoice_id.
    const reusable = await db.payment.findFirst({
      where: {
        userId: user.id,
        provider: "CAMERPAY",
        status: "PENDING",
        providerTxId: null,
        orderId: order.id,
        amount,
        createdAt: { gt: new Date(Date.now() - RETRY_WINDOW_MS) },
      },
      orderBy: { createdAt: "desc" },
      select: { providerRef: true },
    });

    const invoiceId = reusable?.providerRef ?? `cmp_${randomUUID()}`;
    if (!reusable) {
      await db.payment.create({
        data: {
          userId: user.id,
          provider: "CAMERPAY",
          providerRef: invoiceId,
          plan,
          orderId: order.id,
          amount,
          currency: "XAF",
          status: "PENDING",
        },
      });
    }

    const result = await initiateCamerPayPayment({
      invoiceId,
      amount,
      customerPhone,
      paymentMethod: CAMERPAY_PAYMENT_METHOD,
      // SEULE source d'activation.
      callbackUrl: `${origin}/api/payments/camerpay/webhook`,
      // Retour navigateur : page de suivi, purement informative, qui n'active
      // jamais rien.
      returnUrl: `${origin}/payment/${invoiceId}`,
    });

    // Mémorise le transaction_uuid pour la relecture serveur au webhook. Une
    // collision sur l'index unique ne doit pas faire échouer un paiement déjà
    // ouvert : le webhook sait de toute façon retrouver la facture par son
    // merchant_invoice_id.
    if (result.uuid) {
      await db.payment
        .update({
          where: { providerRef: invoiceId },
          data: { providerTxId: result.uuid },
        })
        .catch((cause: unknown) => {
          console.error("[payments/camerpay] providerTxId non enregistré", cause);
        });
    }

    if (!result.payUrl) {
      // CamerPay a accepté la demande mais ne nous donne pas de page de
      // règlement : impossible d'envoyer l'utilisateur payer.
      console.error("[payments/camerpay] réponse sans pay_url");
      return NextResponse.json(
        { error: t.unavailable },
        { status: 502 },
      );
    }

    return NextResponse.json({ url: result.payUrl, ref: invoiceId });
  } catch (cause) {
    // Timeout, 5xx, corps illisible… La trace reste PENDING et pourra être
    // rejouée sous le même merchant_invoice_id. Aucun détail prestataire
    // n'est renvoyé au navigateur.
    console.error("[payments/camerpay] init", cause);
    return NextResponse.json(
      { error: t.unavailable },
      { status: 502 },
    );
  }
}
