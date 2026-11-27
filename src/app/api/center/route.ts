import { requestLocale } from "@/i18n/config";
import { center as messages } from "@/i18n/messages/center";
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireCenterAdmin } from "@/lib/admin-guard";
import { activeSeats, pendingSeatCredits, seatsValidUntil } from "@/lib/center-seats";
import { db } from "@/lib/db";

/** Clé d'invitation courte et URL-safe. */
function newInviteCode(): string {
  return randomBytes(9).toString("base64url"); // ~12 caractères
}

/** Détail du centre géré par le CENTER_ADMIN connecté + ses membres. */
export async function GET(request: Request) {
  const t = messages[requestLocale(request)].api;
  const session = await requireCenterAdmin();
  if (!session?.user?.id) {
    return NextResponse.json({ error: t.forbidden }, { status: 403 });
  }
  const center = await db.center.findUnique({
    where: { ownerId: session.user.id },
    include: {
      members: {
        select: { id: true, email: true, name: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!center) return NextResponse.json({ center: null, members: [] });

  const [seats, validUntil, pending] = await Promise.all([
    activeSeats(db, center.id),
    seatsValidUntil(db, center.id),
    pendingSeatCredits(db, center.id),
  ]);

  return NextResponse.json({
    center: {
      id: center.id,
      name: center.name,
      inviteCode: center.inviteCode,
      // Sièges ACTIFS (dotations non expirées), pas le compteur historique.
      seats,
      seatsValidUntil: validUntil?.getTime() ?? null,
      // Crédits de renouvellements payés d'avance, versés au début de la période.
      pendingCredits: pending.credits,
      pendingCreditsAt: pending.nextAt?.getTime() ?? null,
      memberCount: center.members.length,
    },
    members: center.members,
  });
}

const createSchema = z.object({ name: z.string().min(2).max(120) });

/** Création du centre (une seule fois par CENTER_ADMIN). */
export async function POST(request: Request) {
  const t = messages[requestLocale(request)].api;
  const session = await requireCenterAdmin();
  if (!session?.user?.id) {
    return NextResponse.json({ error: t.forbidden }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: t.invalidName }, { status: 400 });
  }

  const existing = await db.center.findUnique({
    where: { ownerId: session.user.id },
  });
  if (existing) {
    return NextResponse.json(
      { error: t.exists },
      { status: 409 },
    );
  }

  const center = await db.center.create({
    data: {
      name: parsed.data.name,
      ownerId: session.user.id,
      inviteCode: newInviteCode(),
    },
  });
  return NextResponse.json({ id: center.id }, { status: 201 });
}
