// Prints a link to a real letter that opens in one minute, to see the whole thing.
//   npm run try -- http://localhost:3000
import { seal } from "../lib/seal";

const site = process.argv[2] ?? "http://localhost:3000";
const hash = await seal({ message: "You waited a whole minute for this.\n\nThe real ones wait for New Year.", to: "Friend", from: "the internet", day: new Date().toISOString().slice(0, 10) }, Date.now() + 60_000);
console.log(`\nOpens in one minute:\n\n${site}/letter#${hash}\n`);
