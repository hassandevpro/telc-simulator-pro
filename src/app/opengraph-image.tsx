import { ImageResponse } from "next/og";

export const alt = "TELC Simulator Pro — entraînement à l’examen telc Deutsch B1 et B2";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image affichée quand un lien du site est partagé. Aplats uniquement. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#ffffff",
          color: "#171717",
          borderTop: "24px solid #1d4ed8",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, letterSpacing: 4 }}>TELC SIMULATOR PRO</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.15 }}>
            Préparez l’examen telc Deutsch B1 et B2
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 36, color: "#1d4ed8" }}>
            Démo gratuite · Paiement par Orange Money
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#525252" }}>
          Service indépendant, non affilié à telc gGmbH.
        </div>
      </div>
    ),
    size,
  );
}
