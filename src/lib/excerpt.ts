/** The start of a text on one line, cut at `length` characters with "…". */
export function excerpt(text: string, length: number) {
  // Array.from splits by character, so an emoji is never cut in half.
  const characters = Array.from(text.replace(/\s+/g, " ").trim());
  if (characters.length <= length) return characters.join("");

  const cut = characters.slice(0, length).join("");
  // End on a whole word, unless the text has no spaces to break at.
  const endsMidWord = characters[length] !== " ";
  const lastSpace = cut.lastIndexOf(" ");
  const shortened =
    endsMidWord && lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
  return `${shortened.trimEnd()}…`;
}
