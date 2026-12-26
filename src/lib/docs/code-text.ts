// Where a line of code may break, the rule every docs page uses (the same rule as Komando's docs).
//
// A line breaks at a space. Inside a long word (over 24 characters) it may also break after `/` or `|`; after
// `,` `=` `&` or `:` with at least two characters before it (not in `://`); and after a `.` in a word over 20
// characters. A piece still longer than 24 characters is cut into chunks of 24. Each chunk is drawn whole
// (white-space: nowrap), so a line never breaks in the middle of a word anywhere else.

const LIMIT = 24;

/** One word of code cut into the chunks it may break between. */
export function wordChunks(word: string): string[] {
  if (word.length <= LIMIT) return [word];
  const pieces: string[] = [];
  let start = 0;
  for (let i = 0; i < word.length - 1; i++) {
    const c = word[i]!;
    const after =
      c === "/" ||
      c === "|" ||
      ((c === "," || c === "=" || c === "&") && i - start >= 2) ||
      (c === ":" && i - start >= 2 && word[i + 1] !== "/") ||
      (c === "." && word.length > 20 && i - start >= 2);
    if (after) {
      pieces.push(word.slice(start, i + 1));
      start = i + 1;
    }
  }
  pieces.push(word.slice(start));
  return pieces.flatMap((piece) => {
    const chunks: string[] = [];
    for (let i = 0; i < piece.length; i += LIMIT) chunks.push(piece.slice(i, i + LIMIT));
    return chunks;
  });
}

/** A line of code as words and the spaces between them: each word is a list of chunks. */
export function codeLine(line: string): Array<{ space: string } | { chunks: string[] }> {
  return line.split(/( +)/).filter((part) => part !== "").map((part) => (part.startsWith(" ") ? { space: part } : { chunks: wordChunks(part) }));
}
