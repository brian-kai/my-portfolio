import "server-only";
import { createElement, type ReactNode } from "react";
import { lineBreakPieces, type Piece } from "../../lib/word-breaks";

// Server components only: lib/word-breaks.ts reads ICU's dictionary, and a browser's may cut a word
// elsewhere than Node's, which would fail hydration. A client component takes the result as a prop.

// The copy is static, so each text is cut once per server process.
const cut = new Map<string, Piece[]>();

/** Passed as separate children, not as an array: they never reorder, and a page with no keys on them is smaller. */
function pieces(text: string): ReactNode[] {
  let known = cut.get(text);
  if (!known) cut.set(text, (known = lineBreakPieces(text)));
  return known.flatMap((piece) => {
    const node = piece.whole ? createElement("span", { className: "whitespace-nowrap" }, piece.text) : piece.text;
    return piece.breakBefore ? [createElement("wbr"), node] : [node];
  });
}

/**
 * Chinese text whose lines break between words (.text-words in app/styles/typography.css): never
 * inside one (生 / 成), never leaving one character and a comma at the start of a line (授，), never
 * inside a name or between a figure and its unit (LLaMA 3 8B, 78K 筆), and never fewer than four
 * characters on the last line.
 */
export function words(text: string): ReactNode {
  return createElement("span", { className: "text-words" }, ...pieces(text));
}

// Where a phrase ends: a full-width comma, enumeration comma, full stop, semicolon, colon,
// exclamation or question mark.
const PHRASE = /[^\uff0c\u3001\u3002\uff1b\uff1a\uff01\uff1f]+[\uff0c\u3001\u3002\uff1b\uff1a\uff01\uff1f]?/g;

/**
 * A short intro set phrase by phrase: each phrase (up to its comma or stop, or as given) is an inline
 * block, so a line breaks between phrases and a phrase moves down whole. One wider than the line
 * wraps inside, between words. Put it in a .text-phrase element, which evens out the lines.
 */
export function phrases(text: string | readonly string[], className = "inline-block"): ReactNode {
  const parts = typeof text === "string" ? (text.match(PHRASE) ?? [text]) : text;
  return parts.flatMap((part, index) => [
    createElement("span", { key: index, className: `text-words ${className}` }, ...pieces(part.trimEnd())),
    // A space between two phrases stays between the boxes, where it hides at the end of a line.
    part.endsWith(" ") ? " " : null,
  ]);
}
