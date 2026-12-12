// An average adult reads about 200 to 250 words a minute.
const WORDS_PER_MINUTE = 200;

/** How many minutes a text takes to read, never less than one. */
export function readingTime(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
