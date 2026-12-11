import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { getPack, type Pack } from "@/config/packs";

/** Création des commandes et preuve de paiement manuel. */

// Sans 0/O ni 1/I : la référence est recopiée à la main.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newReference(): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `PS-${code}`;
}

/** Pack achetable aujourd'hui : en vente dans la config ET actif en base. */
export async function sellablePack(packId: string): Promise<Pack | null> {
  const pack = getPack(packId);
  if (!pack?.onSale) return null;
  const row = await db.pack.findUnique({ where: { id: packId }, select: { active: true } });
  return row?.active ? pack : null;
}

/** Date d'examen « AAAA-MM-JJ », ni passée ni à plus de deux ans. */
export function parseExamDate(value: string | null | undefined, now = new Date()): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  const days = (date.getTime() - now.getTime()) / 86_400_000;
  return days >= -1 && days <= 730 ? date : null;
}

/**
 * Commande en attente. Le montant vient de la config serveur, jamais du
 * client. Une commande sans preuve du même pack est réutilisée : revenir sur
 * la page n'empile pas les commandes.
 */
export async function openOrder(input: {
  userId: string;
  pack: Pack;
  paymentMethod: "orange_money" | "camerpay";
  examDate?: Date | null;
}) {
  const { userId, pack, paymentMethod } = input;
  const examDate = pack.asksExamDate ? (input.examDate ?? null) : null;
  const reusable = await db.order.findFirst({
    where: {
      userId,
      packId: pack.id,
      paymentMethod,
      status: "pending",
      amountXaf: pack.priceXaf,
      proofSubmittedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });
  if (reusable) {
    return db.order.update({ where: { id: reusable.id }, data: { examDate } });
  }
  return db.order.create({
    data: {
      reference: newReference(),
      userId,
      packId: pack.id,
      amountXaf: pack.priceXaf,
      paymentMethod,
      examDate,
    },
  });
}

export type ProofResult = "saved" | "not-found" | "duplicate";

/**
 * Enregistre le numéro payeur et l'ID de transaction. Ne change JAMAIS le
 * statut : seul un administrateur valide.
 */
export async function submitProof(input: {
  userId: string;
  reference: string;
  payerPhone: string;
  transactionId: string;
}): Promise<ProofResult> {
  const transactionId = input.transactionId.trim().toUpperCase();
  const used = await db.order.findFirst({
    where: {
      paymentReference: transactionId,
      status: { in: ["pending", "paid"] },
      NOT: { reference: input.reference },
    },
    select: { id: true },
  });
  if (used) return "duplicate";
  const updated = await db.order.updateMany({
    where: {
      reference: input.reference,
      userId: input.userId,
      status: "pending",
      paymentMethod: "orange_money",
    },
    data: {
      payerPhone: input.payerPhone,
      paymentReference: transactionId,
      proofSubmittedAt: new Date(),
    },
  });
  return updated.count === 1 ? "saved" : "not-found";
}
