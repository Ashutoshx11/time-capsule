const DISTRESS =
  /\b(kill(ing)? myself|end(ing)? my (own )?life|suicid\w*|want to die|don'?t want to (be alive|live|be here) any ?more|take my (own )?life|self[- ]harm|hurt(ing)? myself|better off without me)\b/i;

/** Checked in the browser only, to show a quiet note. Nothing is blocked or sent. */
export const inDistress = (text: string) => DISTRESS.test(text);
