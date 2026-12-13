import type { Metadata } from "next";
import { MyLetter } from "@/components/forms/my-letter";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Find or withdraw a letter", alternates: { canonical: "/my-letter" } };

export default function MyLetterPage() {
  return (
    <Page
      title={
        <>
          Find <em>your letter</em>
        </>
      }
      lead="Use the private key you were given when you sealed it. You can check on your letter, or take it back for good."
    >
      <MyLetter />
    </Page>
  );
}
