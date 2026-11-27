import { NextResponse } from "next/server";
import { requestLocale } from "@/i18n/config";
import { pricing } from "@/i18n/messages/pricing";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { paymentRateLimit } from "@/lib/payments/rate-limit";
import { db } from "@/lib/db";
import { getPlanPrice } from "@/config/pricing";
import { guardPlanPurchase } from "@/lib/plan-purchase";
import { stripe } from "@/lib/payments/stripe";

const schema = z.object({ plan: z.enum(["STUDENT", "PREMIUM"]) });

/**
 * Ouvre une session Stripe Checkout (paiement ponctuel, 30 jours d'accès)
 * et renvoie l'URL de règlement hébergée. L'activation du plan se fait au
 * webhook `checkout.session.completed`, jamais sur le retour navigateur.
 */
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
    return NextResponse.json({ error: t.invalidPlan }, { status: 400 });
  }
  const price = getPlanPrice(parsed.data.plan);
  if (!price) {
    return NextResponse.json({ error: t.invalidPlan }, { status: 400 });
  }

  // Gardes d'achat : plan sans échéance, Student pendant Premium (lib/plan-purchase.ts).
  const blocked = await guardPlanPurchase(user.id, price.plan, locale);
  if (blocked) return blocked;

  const origin = new URL(request.url).origin;

  try {
    const checkout = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: Math.round(price.eur * 100),
            product_data: {
              name: `TELC Simulator Pro — ${price.label} (30 Tage)`,
            },
          },
        },
      ],
      metadata: { userId: user.id, plan: price.plan },
      success_url: `${origin}/dashboard?payment=success`,
      cancel_url: `${origin}/pricing?payment=cancel`,
    });

    await db.payment.create({
      data: {
        userId: user.id,
        provider: "STRIPE",
        providerRef: checkout.id,
        plan: price.plan,
        amount: price.eur,
        currency: "EUR",
        status: "PENDING",
      },
    });

    return NextResponse.json({ url: checkout.url });
  } catch (cause) {
    console.error("[payments/stripe] init", cause);
    return NextResponse.json(
      { error: t.unavailable },
      { status: 500 },
    );
  }
}
