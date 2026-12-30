/**
 * User-generated content: plain text only (newlines preserved). React escapes output; no HTML/markdown.
 */
export function PlainText({ text, className }: { text: string; className?: string }) {
  const lines = text.split("\n");
  return (
    <span className={className}>
      {lines.map((line, index) => (
        <span key={index}>
          {index > 0 ? <br /> : null}
          {line}
        </span>
      ))}
    </span>
  );
}