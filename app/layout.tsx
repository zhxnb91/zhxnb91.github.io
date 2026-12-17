import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
const title = "电波长城 · 一条会滚的红色通信史诗";
const description = "从 1930 年龙冈的半部电台，到 2026 年的 5G 与北斗。往下滚，一条电波穿过雪山、窑洞和弄堂，连成一道看不见的长城。";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "电波长城",
    locale: "zh_CN",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "电波长城" }]
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"]
  },
  appleWebApp: { capable: true, title: "电波长城", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" }
    ],
    apple: "/icon-192.png"
  }
};

export const viewport: Viewport = {
  themeColor: "#04050a",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <noscript><p style={{ padding: 24, color: "#f4e8d2", background: "#04050a" }}>这个页面用到了 Canvas 和 WebAudio，需要开启 JavaScript 才能看到。</p></noscript>
      </body>
    </html>
  );
}
