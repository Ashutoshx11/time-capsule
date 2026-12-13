import type { Metadata, Viewport } from "next";
import { Motion } from "@/components/motion";
import { Sky } from "@/components/sky";
import { SITE_URL } from "@/lib/site";
import { BUILT_YEAR } from "@/lib/time";
import { fell, hand, mono, read } from "./fonts";
import "./globals.css";

const title = `Write a letter to ${BUILT_YEAR}`;
const description =
  "Seal a letter and send it to someone you love. It opens at midnight on January 1, and nobody can read it sooner.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s — The Internet's Time Capsule" },
  description,
  applicationName: "The Internet's Time Capsule",
  openGraph: { type: "website", siteName: "The Internet's Time Capsule", title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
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
