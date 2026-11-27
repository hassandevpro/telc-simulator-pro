"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signIn } from "next-auth/react";
import { Button, Card } from "@/components/ui";
import { GoogleButton } from "./GoogleButton";

// La politique de sécurité interdit eval : Zod ne tente pas de le détecter.
z.config({ jitless: true });

const registerFormSchema = z
  .object({
    name: z.string().min(2, "Bitte Ihren Namen angeben."),
    email: z.email("Bitte eine gültige E-Mail-Adresse angeben."),
    phone: z
      .string()
      .min(6, "Bitte eine gültige Telefonnummer angeben.")
      .regex(/^[+()\d][\d\s()-]{5,}$/, "Bitte eine gültige Telefonnummer angeben."),
    password: z.string().min(8, "Mindestens 8 Zeichen."),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "Die Passwörter stimmen nicht überein.",
  });

type RegisterValues = z.infer<typeof registerFormSchema>;

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-[13px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Inscription : POST /api/auth/register puis connexion automatique. */
export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerFormSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      }),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setServerError(data?.error ?? "Registrierung fehlgeschlagen.");
      return;
    }

    const data = (await response.json().catch(() => null)) as {
      verificationRequired?: boolean;
    } | null;

    if (data?.verificationRequired) {
      // Vérification active : on invite à confirmer l'e-mail, pas de connexion.
      setRegisteredEmail(values.email);
      return;
    }

    // Vérification désactivée : connexion immédiate, puis on pousse le
    // nouveau compte vers les tarifs (achat) avec un message de bienvenue.
    await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    router.push("/pricing?welcome=1");
    router.refresh();
  };

  if (registeredEmail) {
    return (
      <Card className="w-full max-w-sm p-6">
        <h1 className="text-base font-semibold">Fast geschafft</h1>
        <p className="mt-3 text-[13px] text-muted">
          Wir haben eine Bestätigungs-E-Mail an{" "}
          <span className="font-medium text-foreground">{registeredEmail}</span>{" "}
          gesendet. Öffnen Sie den Link darin, um Ihr Konto zu aktivieren, und
          melden Sie sich anschließend an.
        </p>
        <p className="mt-4 text-[12px] text-muted">
          <Link
            href="/login"
            className="text-accent underline underline-offset-2"
          >
            Zur Anmeldung
          </Link>
        </p>
      </Card>
    );
  }

  const field = (
    id: keyof RegisterValues,
    label: string,
    type: string,
    autoComplete: string,
  ) => (
    <div>
      <label htmlFor={`reg-${id}`} className="text-[13px] font-medium">
        {label}
      </label>
      <input
        id={`reg-${id}`}
        type={type}
        autoComplete={autoComplete}
        className={inputClass}
        {...register(id)}
      />
      {errors[id] ? (
        <p className="mt-1 text-[12px] text-danger">{errors[id]?.message}</p>
      ) : null}
    </div>
  );

  return (
    <Card className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">Registrieren</h1>
      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      >
        {field("name", "Name", "text", "name")}
        {field("email", "E-Mail", "email", "email")}
        {field("phone", "Telefon (WhatsApp)", "tel", "tel")}
        {field("password", "Passwort", "password", "new-password")}
        {field("confirm", "Passwort wiederholen", "password", "new-password")}

        {serverError ? (
          <p className="text-[12px] text-danger">{serverError}</p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Wird registriert…" : "Konto erstellen"}
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-border" />
        oder
        <span className="h-px flex-1 bg-border" />
      </div>
      <GoogleButton
        label="Mit Google registrieren"
        callbackUrl="/pricing?welcome=1"
      />

      <p lang="fr" className="mt-3 text-[12px] text-muted">
        En créant un compte (e-mail ou Google), vous acceptez les{" "}
        <Link href="/cgv" className="underline underline-offset-2">conditions générales</Link>{" "}
        et la{" "}
        <Link href="/confidentialite" className="underline underline-offset-2">politique de confidentialité</Link>.
      </p>

      <p className="mt-4 text-[12px] text-muted">
        Bereits registriert?{" "}
        <Link
          href="/login"
          className="text-accent underline underline-offset-2"
        >
          Anmelden
        </Link>
      </p>
    </Card>
  );
}
