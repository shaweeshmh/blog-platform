import { excerpt } from "./excerpt";
import { readingTime } from "./reading-time";

const EXCERPT_LENGTH = 200;

/**
 * A post as the list shows it, with the content cut down to an excerpt and
 * its reading time. Used
 * by the API and by the browser, so a post the user just saved looks the same
 * in the list as one that came from the server.
 */
export function toPostSummary<T extends { content: string }>({
  content,
  ...post
}: T) {
  return {
    ...post,
    excerpt: excerpt(content, EXCERPT_LENGTH),
    readingTime: readingTime(content),
  };
}
