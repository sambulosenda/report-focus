import assert from "node:assert/strict";
import { test } from "node:test";
import { frontLayout, fullRows, sameRun, unseen } from "../src/lib/home";
import { looksTitleCase, smartQuotes, smartQuotesHtml } from "../src/lib/typography";
import { renderMarkdown } from "../src/lib/markdown";

const now = Date.parse("2026-12-27T12:00:00Z");
const story = (id: number, days: number) => ({ id, publishedAt: new Date(now - days * 864e5) });

test("a busy front keeps its column and drops stale stories unless they are pinned", () => {
  const stack = [story(1, 0), story(2, 1), story(3, 40), story(4, 3), story(5, 60)];
  assert.deepEqual(frontLayout(stack, new Set([5]), now), { quiet: false, stories: [stack[0], stack[1], stack[3], stack[4]] });
});

test("a quiet front shows at most four stories in a row", () => {
  const stack = [story(1, 13), story(2, 54), story(3, 54), story(4, 55), story(5, 55)];
  const front = frontLayout(stack, new Set(), now);
  assert.equal(front.quiet, true);
  assert.deepEqual(front.stories.map((s) => s.id), [1, 2, 3, 4]);
  assert.deepEqual(frontLayout([], new Set(), now), { quiet: true, stories: [] });
});

test("related headlines come from within a month of the lead", () => {
  assert.equal(sameRun(story(1, 16), story(2, 40)), true);
  assert.equal(sameRun(story(1, 16), story(2, 60)), false);
  assert.equal(sameRun(story(1, 16), { id: 2, publishedAt: null }), false);
});

test("an old pinned story stays on the page without making the day busy", () => {
  const stack = [story(1, 1), story(2, 2), story(3, 40), story(4, 41), story(5, 60)];
  const front = frontLayout(stack, new Set([5]), now);
  assert.equal(front.quiet, true);
  assert.deepEqual(front.stories.map((s) => s.id), [1, 2, 3, 5]);
});

test("blocks skip stories already on the page", () => {
  assert.deepEqual(unseen([story(1, 0), story(2, 0), story(3, 0)], new Set([1]), 1).map((s) => s.id), [2]);
});

test("section blocks fill whole rows of three", () => {
  const sizes = [0, 1, 2, 3, 4, 5, 6, 7, 10].map((n) => fullRows(Array.from({ length: n }, (_, i) => i)).length);
  assert.deepEqual(sizes, [0, 1, 2, 3, 3, 3, 6, 6, 6]);
});

test("quotes and apostrophes are typeset for display", () => {
  assert.equal(smartQuotes(`Zuma's "clean-up" ('technical fault')`), "Zuma’s “clean-up” (‘technical fault’)");
  assert.equal(smartQuotes("farmers' rights in the '90s"), "farmers’ rights in the ’90s");
  assert.equal(smartQuotes("Chin’ono “said”"), "Chin’ono “said”");
});

test("typeset HTML leaves attributes, code and escaped markup alone", () => {
  assert.equal(smartQuotesHtml('<p>&quot;<em>No</em>,&quot; she said. <a href="/a" title="it&#39;s">It&#39;s</a></p><p>&quot;Yes&quot;</p>'), '<p>“<em>No</em>,” she said. <a href="/a" title="it&#39;s">It’s</a></p><p>“Yes”</p>');
  assert.equal(smartQuotesHtml("<pre><code>a = &quot;b&quot;</code></pre>"), "<pre><code>a = &quot;b&quot;</code></pre>");
  assert.equal(renderMarkdown('"`yes`"').trim(), "<p>“<code>yes</code>”</p>");
  assert.equal(renderMarkdown('said:&nbsp;"Yes"').trim(), "<p>said:\u00a0“Yes”</p>");
  assert.match(renderMarkdown(`<script>alert("x")</script>`), /&lt;script&gt;/);
});

test("the newsroom spots title-case headlines", () => {
  assert.equal(looksTitleCase("Mchunu Demands Mkhwanazi Produce Evidence in Police Corruption Row"), true);
  assert.equal(looksTitleCase("Mchunu demands Mkhwanazi produce evidence in police corruption row"), false);
  assert.equal(looksTitleCase("Cyril Ramaphosa"), false);
  assert.equal(looksTitleCase("President Cyril Ramaphosa meets Donald Trump in Washington"), false);
});

test("a quote typed with quotation marks goes without the large drawn one", () => {
  assert.match(renderMarkdown('> "We are not going back," the minister said.\n> — Lands minister'), /^<blockquote class="quoted"><p>“We are not going back,”/);
  assert.match(renderMarkdown("> We are not going back."), /^<blockquote><p>/);
});
