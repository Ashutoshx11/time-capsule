import type { Metadata } from "next";
import { Desk } from "@/components/keeper/desk";

export const metadata: Metadata = { title: "Keeper’s desk", robots: { index: false, follow: false } };

export default function Keeper() {
  return <Desk />;
}
