/**
 * Typographic quotes and apostrophes for display. Stories come from many keyboards, so some headlines had
 * straight quotes and some curly. The stored text is left as the writer typed it.
 */
function curl(text: string, before: string) {
  let prev = before;
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    // A quote opens at the start of a line and after a space, bracket, dash or another opening quote.
    const opens = prev === "" || /[\s([{—–\-/“‘]/.test(prev);
    let next = c;
    if (c === '"') next = opens ? "“" : "”";
    // '90s and '24 are cut-off years, which take an apostrophe.
    else if (c === "'") next = opens && !/^\d\d(?:s\b|\b(?!'))/.test(text.slice(i + 1)) ? "‘" : "’";
    out += next;
    prev = next;
  }
  return { out, prev };
}

export function smartQuotes(text: string) {
  return curl(text, "").out;
}

const INLINE = /^<\/?(?:a|em|strong|del|b|i|span|code)\b/i;

/** The same for rendered HTML: only the words between tags change, never attributes or code. */
export function smartQuotesHtml(html: string) {
  let prev = "";
  let code = 0;
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<(?:code|pre)\b/i.test(part)) code++;
        else if (/^<\/(?:code|pre)\b/i.test(part)) code--;
        if (!INLINE.test(part)) prev = "";
        return part;
      }
      if (!part) return part;
      if (code > 0) {
        prev = part.slice(-1);
        return part;
      }
      const done = curl(part.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, "\u00a0"), prev);
      prev = done.prev;
      return done.out;
    })
    .join("");
}

const SMALL_WORDS = new Set(["with", "from", "into", "over", "after", "amid", "than", "that", "their"]);

/** True when every longer word of a headline starts with a capital, which is not house style. */
export function looksTitleCase(headline: string) {
  const words = headline.split(/\s+/).slice(1).filter((w) => /^[A-Za-z][A-Za-z'’-]{3,}$/.test(w));
  // One lower-case word such as "meets" is enough to show the capitals around it are names.
  return words.length >= 4 && words.every((w) => /^[A-Z]/.test(w) || SMALL_WORDS.has(w));
}
