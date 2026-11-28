import "server-only";
import { siteUrl } from "@/config/site";
import { db } from "@/lib/db";
import { sendRenewalReminderEmail } from "@/lib/email";
import { formatDateFr } from "@/lib/payments/payment-state";

/**
 * Relances avant la fin d'un accès de 30 jours. Un passage par jour :
 *  - J0 : l'accès se termine dans les 24 heures ;
 *  - J3 : il se termine dans 1 à 3 jours (la fenêtre de deux jours rattrape
 *    un passage manqué ; la contrainte unique empêche tout doublon).
 * Un accès renouvelé change de date de fin : il sort de la fenêtre.
 */
const DAY_MS = 86_400_000;
const WINDOWS = [
  { kind: "J0", from: 0, to: DAY_MS },
  { kind: "J3", from: DAY_MS, to: 3 * DAY_MS },
] as const;

const BATCH = 80;
const SEND_TIMEOUT_MS = 8_000;
/** Arrêt avant la limite de durée de la fonction. */
const BUDGET_MS = 45_000;

export interface ReminderCounts {
  sent: number;
  alreadySent: number;
  errors: number;
  /** Restés à traiter faute de temps. */
  deferred: number;
}

function withTimeout(task: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    task,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("délai d'envoi dépassé")), SEND_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
}

export async function sendRenewalReminders(now: Date = new Date()): Promise<ReminderCounts> {
  const started = Date.now();
  const counts: ReminderCounts = { sent: 0, alreadySent: 0, errors: 0, deferred: 0 };
  const renewUrl = `${siteUrl()}/pricing`;

  for (const window of WINDOWS) {
    const users = await db.user.findMany({
      where: {
        plan: { not: "FREE" },
        planExpiresAt: {
          gt: new Date(now.getTime() + window.from),
          lte: new Date(now.getTime() + window.to),
        },
        // Déjà relancés pour CETTE échéance : filtrés après lecture, la date
        // de fin ne pouvant pas être comparée entre tables dans la requête.
      },
      orderBy: { planExpiresAt: "asc" },
      select: {
        id: true,
        email: true,
        planExpiresAt: true,
        renewalReminders: { where: { kind: window.kind }, select: { accessEndsAt: true } },
      },
    });

    const due = users.filter(
      (user) =>
        !user.renewalReminders.some(
          (reminder) => reminder.accessEndsAt.getTime() === user.planExpiresAt!.getTime(),
        ),
    );
    counts.alreadySent += users.length - due.length;

    for (const [index, user] of due.entries()) {
      if (counts.sent + counts.errors >= BATCH || Date.now() - started > BUDGET_MS) {
        counts.deferred += due.length - index;
        break;
      }
      const accessEndsAt = user.planExpiresAt!;
      // Réservation AVANT l'envoi : deux passages simultanés n'écrivent pas
      // deux fois. skipDuplicates s'appuie sur la contrainte unique.
      const claim = await db.renewalReminder.createMany({
        data: [{ userId: user.id, kind: window.kind, accessEndsAt }],
        skipDuplicates: true,
      });
      if (claim.count === 0) {
        counts.alreadySent += 1;
        continue;
      }
      try {
        await withTimeout(
          sendRenewalReminderEmail(user.email, {
            endsOn: formatDateFr(accessEndsAt),
            renewUrl,
          }),
        );
        counts.sent += 1;
      } catch (cause) {
        counts.errors += 1;
        // Réservation relâchée : le prochain passage réessaiera.
        await db.renewalReminder.deleteMany({
          where: { userId: user.id, kind: window.kind, accessEndsAt },
        });
        console.error(
          "[relances] envoi échoué pour",
          user.id,
          cause instanceof Error ? cause.message : "erreur inconnue",
        );
      }
    }
  }
  return counts;
}
