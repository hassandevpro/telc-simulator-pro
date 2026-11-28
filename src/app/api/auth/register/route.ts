import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";
import { createVerificationToken } from "@/lib/verification";
import { emailVerificationRequired } from "@/lib/auth-policy";

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email(),
  password: z.string().min(8).max(200),
  // Numéro de téléphone (WhatsApp) — 6 à 20 caractères, chiffres et
  // symboles usuels (+, espaces, tirets). Sert au paiement et au contact.
  phone: z
    .string()
    .min(6)
    .max(20)
    .regex(/^[+()\d][\d\s()-]{5,}$/, "Numéro invalide."),
});

/** Inscription candidat : validation Zod, unicité e-mail, hash bcrypt. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Ungültige Angaben. Passwort: mindestens 8 Zeichen; bitte auch eine gültige Telefonnummer angeben.",
      },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Diese E-Mail-Adresse ist bereits registriert." },
        { status: 409 },
      );
    }

    // La vérification d'e-mail est OPTIONNELLE : activée uniquement si
    // EMAIL_VERIFICATION_REQUIRED="true" (à mettre quand Resend + domaine
    // d'envoi sont prêts). Par défaut, le compte est créé déjà vérifié et
    // la connexion est immédiate — on ne bloque personne faute d'e-mail.
    // Lecture centralisée (lib/auth-policy) : la connexion applique
    // exactement le même critère, il ne peut donc pas y avoir de compte créé
    // « déjà vérifié » d'un côté et refusé de l'autre.
    const verificationRequired = emailVerificationRequired();

    await db.user.create({
      data: {
        email,
        name: parsed.data.name,
        phone: parsed.data.phone.trim(),
        passwordHash: await bcrypt.hash(parsed.data.password, 10),
        role: "STUDENT",
        plan: "FREE",
        emailVerified: verificationRequired ? null : new Date(),
      },
    });

    if (verificationRequired) {
      // Envoi du lien de vérification (best-effort : un échec d'e-mail ne
      // doit pas faire échouer l'inscription — renvoi possible ensuite).
      try {
        const token = await createVerificationToken(email);
        const verifyUrl = `${new URL(request.url).origin}/api/auth/verify?token=${token}`;
        await sendVerificationEmail(email, verifyUrl);
      } catch (cause) {
        console.error("[register] envoi vérification échoué", cause);
      }
    }

    return NextResponse.json(
      { ok: true, verificationRequired },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Registrierung derzeit nicht möglich." },
      { status: 500 },
    );
  }
}
