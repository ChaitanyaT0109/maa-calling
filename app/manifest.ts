/**
 * Lets a family put the site on her phone's home screen, so she opens her
 * dial from one icon. The icons are the ones the site already draws.
 */
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maa Calling",
    short_name: "Maa Calling",
    description: "She speaks to the operator in her own language. Her family calls back.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7efdc",
    theme_color: "#f7efdc",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
