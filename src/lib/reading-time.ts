// An average adult reads about 200 to 250 words a minute.
const WORDS_PER_MINUTE = 200;

/** How many minutes a text takes to read, rounded to the nearest minute. */
export function readingTime(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.round(words / WORDS_PER_MINUTE);
}
