import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "电波长城 · 一条会滚的红色通信史诗",
    short_name: "电波长城",
    description: "从 1930 年龙冈的半部电台，到 2026 年的 5G 与北斗。",
    start_url: "/",
    display: "standalone",
    background_color: "#04050a",
    theme_color: "#0b0505",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }
    ]
  };
}
