/**
 * Local text checks. They never block anyone. In the browser they show a quiet
 * note, and on the server they put a letter at the front of the review queue.
 * Nothing is sent to an outside service.
 */
export type Flag = "contact" | "link" | "distress" | "language" | "spam";

const EMAIL = /[\p{L}\d._%+-]+@[\p{L}\d-]+(\.[\p{L}\d-]+)+/iu;
const LINK = /(https?:\/\/|www\.)\S+|\b[a-z\d-]{2,}\.(com|net|org|io|co|me|xyz|shop|app|in|ru|info)\b/i;
const PHONE = /(?:\+?\d[\s().-]?){9,15}/;
const DISTRESS =
  /\b(kill(ing)? myself|end(ing)? my (own )?life|suicid\w*|want to die|don'?t want to (be alive|live|be here) any ?more|take my (own )?life|self[- ]harm|hurt(ing)? myself|better off without me)\b/i;
const LANGUAGE = /\b(nigg(er|a)s?|fagg?ots?|kikes?|chinks?|spics?|trann(y|ies)|retards?|rape (you|her|him|them)|gas the)\b/i;

export function screen(text: string): Flag[] {
  const flags: Flag[] = [];
  if (DISTRESS.test(text)) flags.push("distress");
  if (LANGUAGE.test(text)) flags.push("language");
  if (EMAIL.test(text) || PHONE.test(text)) flags.push("contact");
  if (LINK.test(text.replace(EMAIL, ""))) flags.push("link");
  if (/(.)\1{24,}/u.test(text) || /(\b\S+\b)(?:\s+\1){9,}/iu.test(text)) flags.push("spam");
  return flags;
}
