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
import { useLocale } from "@/i18n/LocaleProvider";
import { auth } from "@/i18n/messages/auth";

// La politique de sécurité interdit eval : Zod ne tente pas de le détecter.
z.config({ jitless: true });

const loginSchema = (t: (typeof auth)["fr"]["validation"]) =>
  z.object({
    email: z.email(t.email),
    password: z.string().min(1, t.passwordRequired),
  });

type LoginValues = z.infer<ReturnType<typeof loginSchema>>;

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-[13px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/** Formulaire de connexion — NextAuth Credentials, sans redirection dure. */
/** Conserve le pack choisi quand le visiteur passe de la connexion à l'inscription. */
function registerHref(callbackUrl: string | null): string {
  const packId = callbackUrl?.match(/\/checkout\/([a-z0-9_]+)/)?.[1];
  return packId ? `/register?pack=${packId}` : "/register";
}

export function LoginForm() {
  const router = useRouter();
  const t = auth[useLocale()];
  const searchParams = useSearchParams();
  const [authError, setAuthError] = useState<string | null>(null);
  const [resendInfo, setResendInfo] = useState<string | null>(null);

  const verifyState = searchParams.get("verify");
  const loginError = searchParams.get("error");
  const passwordWasReset = searchParams.get("reset") === "success";

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema(t.validation)) });

  const onSubmit = async (values: LoginValues) => {
    setAuthError(null);
    setResendInfo(null);
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    if (result?.error) {
      setAuthError(t.login.failed);
      return;
    }
    router.push(searchParams.get("callbackUrl") ?? "/dashboard");
    router.refresh();
  };

  const resendVerification = async () => {
    setResendInfo(null);
    const email = getValues("email");
    if (!email) {
      setResendInfo(t.login.resendNeedsEmail);
      return;
    }
    await fetch("/api/auth/verify/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setResendInfo(t.login.resent);
  };

  return (
    <Card className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">{t.login.title}</h1>

      {passwordWasReset ? (
        <p role="status" className="mt-3 rounded-sm border border-border bg-surface px-3 py-2 text-[12px] text-foreground">
          {t.login.passwordReset}
        </p>
      ) : null}
      {verifyState === "success" ? (
        <p className="mt-3 rounded-sm border border-border bg-surface px-3 py-2 text-[12px] text-foreground">
          {t.login.verified}
        </p>
      ) : null}
      {loginError === "ACCOUNT_UNVERIFIED" ? (
        <p className="mt-3 rounded-sm border border-danger px-3 py-2 text-[12px] text-danger">
          {t.login.accountUnverified}
        </p>
      ) : null}
      {loginError === "GOOGLE_EMAIL_UNVERIFIED" ? (
        <p className="mt-3 rounded-sm border border-danger px-3 py-2 text-[12px] text-danger">
          {t.login.googleUnverified}
        </p>
      ) : null}
      {verifyState === "invalid" ? (
        <p className="mt-3 rounded-sm border border-danger px-3 py-2 text-[12px] text-danger">
          {t.login.invalidLink}
        </p>
      ) : null}

      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      >
        <div>
          <label htmlFor="login-email" className="text-[13px] font-medium">
            {t.fields.email}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className={inputClass}
            {...register("email")}
          />
          {errors.email ? (
            <p className="mt-1 text-[12px] text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="login-password" className="text-[13px] font-medium">
            {t.fields.password}
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            {...register("password")}
          />
          <p className="mt-1 text-right">
            <Link
              href="/forgot-password"
              className="inline-block py-1 text-[12px] text-accent underline underline-offset-2"
            >
              {t.login.forgot}
            </Link>
          </p>
          {errors.password ? (
            <p className="mt-1 text-[12px] text-danger">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        {authError ? (
          <div className="space-y-1">
            <p className="text-[12px] text-danger">{authError}</p>
            <button
              type="button"
              onClick={() => void resendVerification()}
              className="text-[12px] text-accent underline underline-offset-2"
            >
              {t.login.resend}
            </button>
          </div>
        ) : null}
        {resendInfo ? (
          <p className="text-[12px] text-muted">{resendInfo}</p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? t.login.submitting : t.login.submit}
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-border" />
        {t.or}
        <span className="h-px flex-1 bg-border" />
      </div>
      <GoogleButton
        label={t.login.google}
        callbackUrl={searchParams.get("callbackUrl") ?? "/dashboard"}
      />

      <p className="mt-4 text-[12px] text-muted">
        {t.login.noAccount}{" "}
        <Link
          href={registerHref(searchParams.get("callbackUrl"))}
          className="text-accent underline underline-offset-2"
        >
          {t.login.register}
        </Link>
      </p>
    </Card>
  );
}
