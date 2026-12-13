import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { env } from "./env";

export type Mail = { to: string; subject: string; text: string; unsubscribe?: string };

/** Sends with Resend. In local development it writes to .mail/ instead. */
export async function send(mail: Mail): Promise<void> {
  const kind = env.mail;
  if (!kind) throw new Error("Email is not set up.");
  if (kind === "file") {
    await mkdir(".mail", { recursive: true });
    await writeFile(`.mail/${Date.now()}-${Math.round(performance.now())}.txt`, `To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      reply_to: env.contact ?? undefined,
      headers: mail.unsubscribe
        ? { "List-Unsubscribe": `<${mail.unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
        : undefined,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Email provider answered ${res.status}`);
}
