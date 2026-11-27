import "server-only";
import { after } from "next/server";

/**
 * Exécute une tâche APRÈS l'envoi de la réponse, pour que sa durée ne soit
 * pas observable par l'appelant. Hors d'une requête Next (tests), `after`
 * lève : la tâche est alors exécutée et attendue sur place.
 */
export async function defer(task: () => Promise<void>): Promise<void> {
  const safe = () =>
    task().catch((cause: unknown) => {
      console.error("[defer]", cause instanceof Error ? cause.message : "erreur inconnue");
    });
  try {
    after(safe);
  } catch {
    await safe();
  }
}
