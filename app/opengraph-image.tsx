import { ImageResponse } from "next/og";

/** L'aperçu d'un lien partagé — Discord, WhatsApp, X, iMessage —, le même dans toutes les langues. */
export const alt = "Imani Quiz";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          background: "radial-gradient(circle at 30% 20%, #3b1d6e 0%, #1a0e2e 70%)",
          color: "#ffffff",
        }}
      >
        <div style={{ fontSize: 150, fontWeight: 900, color: "#ffc63d", letterSpacing: -4 }}>Imani Quiz</div>
        <div style={{ fontSize: 44, color: "#d9c8ff" }}>Quiz · Multiplayer · Battle Royale</div>
        <div style={{ fontSize: 32, color: "#9f8cc9", marginTop: 20 }}>imaniquiz.co</div>
      </div>
    ),
    size,
  );
}
