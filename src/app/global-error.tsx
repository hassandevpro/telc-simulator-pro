"use client";

import "./globals.css";

/**
 * Dernier recours : la mise en page racine a échoué. La langue du visiteur
 * n'est pas connue ici, le message est donc donné en français et en allemand.
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="fr">
      <body>
        <title>Un problème est survenu — TELC Simulator Pro</title>
        <main className="mx-auto max-w-md px-4 py-16">
          <h1 className="text-xl font-semibold">Un problème est survenu</h1>
          <p className="mt-2 text-[14px] text-muted">
            Vérifiez votre connexion, puis réessayez.
          </p>
          <p lang="de" className="mt-2 text-[14px] text-muted">
            Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 min-h-11 rounded-sm border border-accent bg-accent px-4 text-[14px] font-medium text-white"
          >
            Réessayer · Erneut versuchen
          </button>
        </main>
      </body>
    </html>
  );
}
