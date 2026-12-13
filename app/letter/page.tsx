import type { Metadata } from "next";
import { Arrival } from "@/components/letter/arrival";

const title = "You have a letter";
const description = "It’s sealed until midnight on January 1. Nobody can open it sooner.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  openGraph: { title, description, url: "/letter", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <Arrival />;
}
