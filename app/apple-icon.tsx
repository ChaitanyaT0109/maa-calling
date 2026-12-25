import { ImageResponse } from "next/og";
import { DialArt, PAPER } from "@/lib/brand/dialArt";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon a phone shows when the site is added to its home screen. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PAPER,
        }}
      >
        <DialArt size={148} />
      </div>
    ),
    size,
  );
}
