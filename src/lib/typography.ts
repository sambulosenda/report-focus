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

const INLINE = /^<\/?(?:a|em|strong|del|b|i|span)\b/i;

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
      if (code > 0 || !part) return part;
      const done = curl(part.replace(/&quot;/g, '"').replace(/&#39;/g, "'"), prev);
      prev = done.prev;
      return done.out;
    })
    .join("");
}

/** True when most longer words of a headline start with a capital, which is not house style. */
export function looksTitleCase(headline: string) {
  const words = headline.split(/\s+/).slice(1).filter((w) => /^[A-Za-z][A-Za-z'’-]{3,}$/.test(w));
  if (words.length < 4) return false;
  return words.filter((w) => /^[A-Z]/.test(w)).length / words.length >= 0.8;
}
