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
      lead="The address may be wrong, or the letter that was here has been taken back by whoever wrote it."
    >
      <Cta href="/" className="mt-10">
        Back to the capsule
      </Cta>
    </Page>
  );
}
