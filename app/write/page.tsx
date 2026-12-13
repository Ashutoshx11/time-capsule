import type { Metadata } from "next";
import { Room } from "@/components/write/room";

export const metadata: Metadata = {
  title: "Write a letter",
  description: "Write a letter, seal it, and send it. It opens at midnight on January 1.",
  alternates: { canonical: "/write" },
};

export default function Page() {
  return <Room />;
}
