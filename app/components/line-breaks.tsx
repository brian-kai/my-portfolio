import type { ReactNode } from "react";

// Chromium's `text-wrap: pretty` (app/styles/typography.css) only keeps a single character off the
// last line of a paragraph, so Chinese text could still end on a line of two or three. These two
// helpers take it from there, in the markup, so every browser gets the same lines.

// Punctuation that may not start a line (full-width commas, stops, colons, question and exclamation
// marks, closing brackets and quotes, and their ASCII forms), so it rides with the character before
// it and is not counted.
const CLOSING = /[\u3001\u3002\uff0c\uff0e\uff1a\uff1b\uff1f\uff01\uff09\u300d\u300f\u300b\u3009\u3011,.;:!?)\]%]/;
// Opening brackets and quotes, full-width or ASCII, which may not end a line: one just before the
// kept tail goes with it.
const OPENING = /[\uff08\u300c\u300e\u300a\u3008\u3010(\[]/;
// Latin words and numbers (LLaMA, Node.js, 114-1) are kept whole.
const WORD = /[A-Za-z0-9._+#-]/;
// Where a phrase ends: a full-width comma, enumeration comma, full stop, semicolon, colon,
// exclamation or question mark.
const PHRASE_END = /[\uff0c\u3001\u3002\uff1b\uff1a\uff01\uff1f]/;

/**
 * Body text whose last `count` characters (punctuation aside) stay on one line, so a wrapped
 * paragraph never ends on two or three characters. They move down together, so a paragraph never
 * gains a line, and one that fits on a line is unchanged.
 */
export function keepTail(text: string, count = 4): ReactNode {
  const chars = Array.from(text);
  let start = chars.length;
  let kept = 0;
  while (start > 0 && kept < count) {
    start -= 1;
    if (!/\s/.test(chars[start]) && !CLOSING.test(chars[start])) kept += 1;
  }
  while (start > 0 && WORD.test(chars[start]) && WORD.test(chars[start - 1])) start -= 1;
  while (start > 0 && OPENING.test(chars[start - 1])) start -= 1;
  if (start === 0) return text;

  return (
    <>
      {chars.slice(0, start).join("")}
      <span className="whitespace-nowrap">{chars.slice(start).join("")}</span>
    </>
  );
}

/**
 * A short intro set phrase by phrase: each phrase (up to its comma or stop) is an inline block, so a
 * line breaks between phrases and a phrase moves down whole. One wider than the line still wraps
 * inside, as usual. Put it in a .text-phrase element, which evens out the lines.
 */
export function phrases(text: string, className = "inline-block"): ReactNode {
  const parts: string[] = [];
  let current = "";
  for (const char of text) {
    current += char;
    if (PHRASE_END.test(char)) {
      parts.push(current);
      current = "";
    }
  }
  if (current) parts.push(current);

  return parts.map((part, index) => (
    <span key={index} className={className}>
      {part}
    </span>
  ));
}
