"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { CAMERPAY_MTN_ENABLED } from "@/config/payments";
import { PLAN_PRICES, type PayablePlan } from "@/config/pricing";
import { guessCameroonOperator, localCameroonDigits } from "@/lib/payments/cameroon-operator";
import { formatAmountFr } from "@/lib/payments/payment-state";

/**
 * Parcours de paiement d'un plan. Mobile Money d'abord : opérateur, numéro
 * demandé d'emblée (prérempli), un seul bouton qui annonce le montant. Carte
 * et Flutterwave en second, seulement s'ils sont configurés.
 * Non connecté → redirection vers la connexion.
 *
 * Aucun de ces boutons n'active quoi que ce soit : l'activation appartient au
 * serveur (webhook ou réconciliation), après vérification chez le
 * prestataire. Le montant affiché est indicatif : le serveur recalcule le sien.
 */

type Provider = "stripe" | "camerpay" | "flutterwave";

export function PlanCheckout({
  plan,
  premiumUntil = null,
  defaultPhone = "",
  showStripe = false,
  showFlutterwave = false,
}: {
  plan: PayablePlan;
  /** Fin du Premium en cours (ms), si actif : Student n'est alors pas proposé. */
  premiumUntil?: number | null;
  /** Numéro du compte connecté, pour préremplir le champ. */
  defaultPhone?: string;
  showStripe?: boolean;
  showFlutterwave?: boolean;
}) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState(defaultPhone);
  // Fin de Premium signalée par le serveur (course : Premium acheté dans un
  // autre onglet depuis le chargement de la page).
  const [blockedUntil, setBlockedUntil] = useState<number | null>(premiumUntil);

  const price = formatAmountFr(PLAN_PRICES[plan].xaf, "XAF");
  const looksMtn = guessCameroonOperator(phone) === "mtn";

  const pay = async (provider: Provider) => {
    if (provider === "camerpay" && !localCameroonDigits(phone)) {
      setError("Saisissez les 9 chiffres de votre numéro Orange Money (6XXXXXXXX).");
      return;
    }
    setBusy(provider);
    setError(null);
    try {
      const response = await fetch(`/api/payments/${provider}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          ...(provider === "camerpay" ? { phone: phone.trim() } : {}),
        }),
      });
      if (response.status === 401) {
        window.location.assign("/login?callbackUrl=/pricing");
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
        code?: string;
        premiumUntil?: number;
      } | null;

      if (response.status === 409 && data?.code === "PREMIUM_ACTIVE") {
        setBlockedUntil(data.premiumUntil ?? Date.now());
        setBusy(null);
        return;
      }
      if (!response.ok || !data?.url) {
        setError(data?.error ?? "Paiement impossible. Réessayez.");
        setBusy(null);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Connexion interrompue. Vérifiez votre réseau, puis réessayez.");
      setBusy(null);
    }
  };

  if (plan === "STUDENT" && blockedUntil) {
    return (
      <div lang="fr" className="space-y-2 rounded-sm border border-border bg-surface p-3 text-[12px]">
        <p className="font-semibold text-foreground">
          Vous avez déjà Premium (jusqu’au{" "}
          {new Date(blockedUntil).toLocaleDateString("fr-FR")}).
        </p>
        <p className="text-muted">
          Student ne peut pas être acheté pendant un abonnement Premium actif.
          Prolongez Premium, ou choisissez Student après cette date.
        </p>
        <a
          href="#plan-PREMIUM"
          className="inline-flex w-full items-center justify-center rounded-sm bg-accent px-3 py-2 text-[13px] font-medium text-white"
        >
          Prolonger Premium
        </a>
      </div>
    );
  }

  return (
    <form
      lang="fr"
      className="space-y-2"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void pay("camerpay");
      }}
    >
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-1 text-[12px] text-muted">Opérateur Mobile Money</legend>
        <label className="flex items-center gap-2 rounded-sm border border-accent px-2 py-2 text-[13px]">
          <input type="radio" name={`operator-${plan}`} checked readOnly className="accent-accent" />
          Orange Money
        </label>
        <label
          aria-disabled={!CAMERPAY_MTN_ENABLED}
          className="flex items-center gap-2 rounded-sm border border-border px-2 py-2 text-[13px] text-muted"
        >
          <input type="radio" name={`operator-${plan}`} disabled={!CAMERPAY_MTN_ENABLED} />
          <span>
            MTN MoMo
            {!CAMERPAY_MTN_ENABLED ? <span className="block text-[11px]">bientôt</span> : null}
          </span>
        </label>
      </fieldset>

      <label className="block text-[12px] text-muted">
        Numéro Orange Money
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="6XXXXXXXX"
          className="mt-1 w-full rounded-sm border border-border bg-background px-2 py-2 text-[16px] text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        />
      </label>

      {looksMtn ? (
        <p role="status" className="text-[12px] text-danger">
          Ce numéro ressemble à un numéro MTN. Le paiement MTN MoMo n’est pas encore
          disponible : vérifiez qu’il s’agit bien d’un compte Orange Money.
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="w-full py-2.5" disabled={busy !== null}>
        {busy === "camerpay" ? "Ouverture du paiement…" : `Payer ${price}`}
      </Button>
      <p className="text-[12px] text-muted">
        Vous allez recevoir une demande de confirmation sur votre téléphone.
      </p>
      <p className="text-[12px] text-muted">
        En payant, vous acceptez les{" "}
        <Link href="/cgv" className="underline underline-offset-2">conditions de vente</Link>{" "}
        et la politique de{" "}
        <Link href="/remboursement" className="underline underline-offset-2">remboursement et crédits</Link>.
      </p>

      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      ) : null}

      {showStripe || showFlutterwave ? (
        <div className="space-y-2 border-t border-border pt-2">
          <p className="text-[12px] text-muted">Autres moyens de paiement</p>
          {showStripe ? (
            <Button className="w-full" disabled={busy !== null} onClick={() => void pay("stripe")}>
              {busy === "stripe" ? "Redirection…" : "Payer par carte bancaire"}
            </Button>
          ) : null}
          {showFlutterwave ? (
            <Button className="w-full" disabled={busy !== null} onClick={() => void pay("flutterwave")}>
              {busy === "flutterwave" ? "Redirection…" : "Mobile Money (autres pays d’Afrique)"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
