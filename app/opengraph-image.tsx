import { ImageResponse } from "next/og";
import { DialArt, INK, INK_SOFT, MARIGOLD_DEEP, PAPER } from "@/lib/brand/dialArt";

export const alt =
  "Maa Calling: the operator is back, and this time she speaks your mother's language.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture a link to this site shows on X, WhatsApp and the rest. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: PAPER,
          padding: "0 80px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 56 }}>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              letterSpacing: 6,
              color: MARIGOLD_DEEP,
              fontWeight: 600,
            }}
          >
            MAA CALLING
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontSize: 70,
              lineHeight: 1.08,
              color: INK,
              fontWeight: 700,
            }}
          >
            The operator is back. This time she speaks your mother&apos;s language.
          </div>
          <div style={{ display: "flex", marginTop: 30, fontSize: 31, lineHeight: 1.4, color: INK_SOFT }}>
            She presses one dial and speaks. You hear her voice, and call her back. Ten Indian languages.
          </div>
        </div>
        <DialArt size={330} />
      </div>
    ),
    size,
  );
}
