// Posts are plain text. A blank line starts a new paragraph and a single line
// break is kept as it is. React escapes the text, so HTML in a post is shown
// as text and never runs.
export function PostBody({ content }: { content: string }) {
  const paragraphs = content.split(/\n\s*\n/);

  return (
    <div className="space-y-5 text-lg/8 text-zinc-800 dark:text-zinc-200">
      {paragraphs.map((paragraph, index) => (
        <p
          key={index}
          dir="auto"
          className="wrap-break-word whitespace-pre-line"
        >
          {paragraph.trim()}
        </p>
      ))}
    </div>
  );
}
