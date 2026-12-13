import type { Metadata } from "next";
import { Shelf } from "@/components/letter/shelf";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Your letters", robots: { index: false } };

export default function Mine() {
  return (
    <Page
      title={
        <>
          Your <em>letters</em>
        </>
      }
      lead="Letters you’ve sent or received in this browser. Clearing your browser’s data removes them, so keep the links somewhere else too."
    >
      <Shelf />
    </Page>
  );
}
