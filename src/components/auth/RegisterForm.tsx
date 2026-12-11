"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signIn } from "next-auth/react";
import { Button, Card } from "@/components/ui";
import { GoogleButton } from "./GoogleButton";
import { getPack } from "@/config/packs";
import { useLocale } from "@/i18n/LocaleProvider";
import { auth } from "@/i18n/messages/auth";

// La politique de sécurité interdit eval : Zod ne tente pas de le détecter.
z.config({ jitless: true });

const registerFormSchema = (t: (typeof auth)["fr"]["validation"]) =>
  z
    .object({
      name: z.string().min(2, t.name),
      email: z.email(t.email),
      phone: z
        .string()
        .min(6, t.phone)
        .regex(/^[+()\d][\d\s()-]{5,}$/, t.phone),
      password: z.string().min(8, t.passwordLength),
      confirm: z.string(),
    })
    .refine((values) => values.password === values.confirm, {
      path: ["confirm"],
      message: t.mismatch,
    });

type RegisterValues = z.infer<ReturnType<typeof registerFormSchema>>;

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-[13px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Inscription : POST /api/auth/register puis connexion automatique. */
export function RegisterForm() {
  const router = useRouter();
  // Venu d'une carte de pack : vers son paiement. Destination construite à
  // partir d'un pack CONNU, jamais d'une adresse lue dans l'URL.
  const pack = getPack(useSearchParams().get("pack") ?? "");
  const afterSignup = pack ? `/checkout/${pack.id}` : "/packs";
  const t = auth[useLocale()];
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerFormSchema(t.validation)) });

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
    }).catch(() => null);
    if (!response) {
      setServerError(t.network);
      return;
    }

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setServerError(data?.error ?? t.register.failed);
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
    router.push(afterSignup);
    router.refresh();
  };

  if (registeredEmail) {
    return (
      <Card className="w-full max-w-sm p-6">
        <h1 className="text-base font-semibold">{t.register.checkTitle}</h1>
        <p className="mt-3 text-[13px] break-words text-muted">
          {t.register.checkBefore}{" "}
          <span className="font-medium text-foreground">{registeredEmail}</span>.{" "}
          {t.register.checkAfter}
        </p>
        <p className="mt-4 text-[12px] text-muted">
          <Link
            href={pack ? `/login?callbackUrl=/checkout/${pack.id}` : "/login"}
            className="text-accent underline underline-offset-2"
          >
            {t.register.toLogin}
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
      <h1 className="text-base font-semibold">{t.register.title}</h1>
      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      >
        {field("name", t.fields.name, "text", "name")}
        {field("email", t.fields.email, "email", "email")}
        {field("phone", t.fields.phone, "tel", "tel")}
        {field("password", t.fields.password, "password", "new-password")}
        {field("confirm", t.fields.confirm, "password", "new-password")}

        {serverError ? (
          <p className="text-[12px] text-danger">{serverError}</p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? t.register.submitting : t.register.submit}
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-border" />
        {t.or}
        <span className="h-px flex-1 bg-border" />
      </div>
      <GoogleButton
        label={t.register.google}
        callbackUrl={afterSignup}
      />

      <p className="mt-3 text-[12px] text-muted">
        {t.register.acceptBefore}{" "}
        <Link href="/cgv" className="underline underline-offset-2">{t.register.terms}</Link>{" "}
        {t.register.and}{" "}
        <Link href="/confidentialite" className="underline underline-offset-2">{t.register.privacy}</Link>.
      </p>

      <p className="mt-4 text-[12px] text-muted">
        {t.register.already}{" "}
        <Link
          href={pack ? `/login?callbackUrl=/checkout/${pack.id}` : "/login"}
          className="text-accent underline underline-offset-2"
        >
          {t.register.login}
        </Link>
      </p>
    </Card>
  );
}
