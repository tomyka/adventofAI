/* The copied message of some days has holes the player must fill, written "(čia parašyk ...)".
   Sent as they are, they go to Gemini word for word, so the day page warns first (#30). */
export const BLANK = /\(čia [^)]*\)/;
export const hasBlanks = (text: string) => BLANK.test(text);
