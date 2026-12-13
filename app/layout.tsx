import type { Metadata, Viewport } from "next";
import { Motion } from "@/components/motion";
import { Sky } from "@/components/sky";
import { SITE_URL } from "@/lib/site";
import { fell, hand, mono, read } from "./fonts";
import "./globals.css";

const title = "The Internet's Time Capsule — Dear Future, We Were Here.";
const description =
  "Write an anonymous letter to 2027. It stays sealed until January 1, then everyone’s letters open together for the world to read.";

const images = [{ url: "/api/card/home", width: 1200, height: 630, alt: "An old envelope under warm light, beside the words: Write a letter to 2027." }];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s — The Internet's Time Capsule" },
  description,
  applicationName: "The Internet's Time Capsule",
  openGraph: { type: "website", siteName: "The Internet's Time Capsule", title, description, url: "/", images },
  twitter: { card: "summary_large_image", title, description, images },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = { themeColor: "#07080d", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fell.variable} ${read.variable} ${mono.variable} ${hand.variable}`}>
      <body className="grain min-h-dvh">
        <a href="#main" className="sr-only z-50 bg-ivory px-4 py-2 text-night focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <Sky />
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
