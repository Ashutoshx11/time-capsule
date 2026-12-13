import type { Metadata } from "next";
import { Cta } from "@/components/chrome";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <Page
      title={
        <>
          Nothing here. <em>Not even a letter.</em>
        </>
      }
      lead="The address is wrong, or it was never finished. If someone sent you a letter, open the link from their message again."
    >
      <Cta href="/" className="mt-10">
        Write a letter
      </Cta>
    </Page>
  );
}
