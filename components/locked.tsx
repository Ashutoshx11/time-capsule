import { Page } from "./page";
import { Cta } from "./chrome";

export function Locked() {
  return (
    <Page
      title={
        <>
          Not yet. <em>It’s still sealed.</em>
        </>
      }
      lead="Nobody visiting this site can read the letters until January 1, 2027."
    >
      <Cta href="/" className="mt-10">
        Back to the capsule
      </Cta>
    </Page>
  );
}
