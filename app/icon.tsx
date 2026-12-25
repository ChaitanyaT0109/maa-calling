import { ImageResponse } from "next/og";
import { DialArt } from "@/lib/brand/dialArt";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

/** The tab icon: the dial. A PNG, because not every browser takes an SVG here. */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
        }}
      >
        <DialArt size={96} />
      </div>
    ),
    size,
  );
}
