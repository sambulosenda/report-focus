import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMarkdown } from "../src/lib/markdown";
import {
  authorLd,
  authorMetaDescription,
  collectionLd,
  hasPublicAuthorProfile,
  isoDuration,
  markdownWordCount,
  metaDescription,
  NOT_FOUND_METADATA,
  organizationLd,
  pagedDescription,
  pagedTitle,
  pageMeta,
  PUBLISHER_LOGO,
  sectionMetaDescription,
  webPageLd,
} from "../src/lib/seo";
import { topicIndex } from "../src/lib/topic-index";
import { TAG_INDEX_MIN, tagName } from "../src/lib/tags";
import { FOOTER_LINKS, INFO_PAGES, orderSections } from "../src/lib/site";

test("metadata preserves abbreviations and does not invent sentence endings", () => {
  const samples = [
    "President Emmerson Mnangagwa signed the Constitution of Zimbabwe Amendment (No. 3) Act into law on Tuesday, lengthening presidential and parliamentary terms from five to seven years.",
    "Rwanda has said it would withdraw from the Economic Community of Central African States (ECCAS), underscoring diplomatic tensions in the region over an offensive this year.",
  ];
  for (const sample of samples) {
    const result = metaDescription(sample);
    assert.ok(result.length <= 155);
    assert.doesNotMatch(result, /(?:parliamentary|No| an)\.$|…$/);
    assert.ok(sample.startsWith(result));
  }
  assert.equal(metaDescription("A short standfirst"), "A short standfirst");
  const sentence = "The authorities published the full report on Tuesday after reviewing the evidence.";
  assert.equal(metaDescription(`${sentence} ${"More details follow ".repeat(10)}`), sentence);
});

test("legacy bylines and datelines do not leak into metadata", () => {
  assert.doesNotMatch(metaDescription("Muhoozi vs Trump is not a tweet-war — it’s Uganda’s election crisis entering Washington’s bloodstream By Brilliant Pongo Report Focus News | Political Analyst & Editor’s Desk The Update Uganda’s Chief of Defence Forces, Gen. Muhoozi Kainerugaba, has issued a public warning aimed at U.S. President…"), /By Brilliant|\|/);
  assert.equal(metaDescription("KIGALI, Rwanda – The report was released."), "The report was released.");
  assert.doesNotMatch(sectionMetaDescription({slug: "us", name: "US"}), /independent reporting and analysis on Zimbabwe/);
});

test("section and author descriptions are full sentences search engines can quote", () => {
  for (const slug of ["zimbabwe", "south-africa", "africa", "us", "world", "politics", "business", "technology", "health", "climate", "sports", "entertainment", "crime"]) {
    const d = sectionMetaDescription({slug, name: slug});
    assert.ok(d.length >= 120 && d.length <= 155 && d.endsWith("."), `${slug}: ${d}`);
  }
  const author = authorMetaDescription("Mickal Dube", null);
  assert.match(author, /Mickal Dube/);
  assert.ok(author.length >= 120 && author.endsWith("."), author);
});

test("topic eligibility ignores wire copy and duplicate spellings in one story", () => {
  const row = { tags: "Cyril Ramaphosa,cyril-ramaphosa", updatedAt: new Date(), author: {name: "Reporter"} };
  assert.equal(topicIndex([row]).size, 0);
  assert.equal(topicIndex(Array.from({length: TAG_INDEX_MIN - 1}, () => row)).size, 0);
  const eligible = topicIndex(Array.from({length: TAG_INDEX_MIN}, () => row));
  assert.equal(eligible.get("cyril-ramaphosa")?.n, TAG_INDEX_MIN);
  for (const [, topic] of eligible) assert.ok(topic.n >= TAG_INDEX_MIN);
  assert.equal(topicIndex(Array.from({length: 10}, () => ({...row, author: {name: "Reuters"}}))).size, 0);
});

test("section pagination redirects without affecting latest or newsroom access", async () => {
  const { NextRequest } = await import("next/server");
  const { middleware } = await import("../src/middleware");
  const section = await middleware(new NextRequest("https://reportfocusnews.com/zimbabwe?page=2"));
  assert.equal(section.status, 308);
  assert.equal(section.headers.get("location"), "https://reportfocusnews.com/zimbabwe/page/2");
  const pageOne = await middleware(new NextRequest("https://reportfocusnews.com/zimbabwe?page=1"));
  assert.equal(pageOne.status, 308);
  assert.equal(pageOne.headers.get("location"), "https://reportfocusnews.com/zimbabwe");
  const pageZero = await middleware(new NextRequest("https://reportfocusnews.com/zimbabwe?page=0"));
  assert.equal(pageZero.status, 308);
  assert.equal(pageZero.headers.get("location"), "https://reportfocusnews.com/zimbabwe");
  const pageBad = await middleware(new NextRequest("https://reportfocusnews.com/zimbabwe?page=abc"));
  assert.equal(pageBad.status, 308);
  assert.equal(pageBad.headers.get("location"), "https://reportfocusnews.com/zimbabwe");
  const latest = await middleware(new NextRequest("https://reportfocusnews.com/latest?page=2"));
  assert.equal(latest.headers.get("location"), null);
  const newsroom = await middleware(new NextRequest("https://reportfocusnews.com/newsroom"));
  assert.equal(newsroom.status, 307);
  assert.match(newsroom.headers.get("location")!, /\/login\?next=/);
});

test("training opt-outs leave search bots under the public allow rule", async () => {
  const { default: robots } = await import("../src/app/robots");
  const rules = robots().rules;
  assert.ok(Array.isArray(rules));
  const disallowAll = Array.isArray(rules[0].disallow) ? rules[0].disallow : [];
  assert.ok(!disallowAll.includes("/login"), "allow crawling /login so noindex is seen");
  assert.ok(!disallowAll.includes("/search"), "allow crawling /search so noindex is seen");
  assert.ok(disallowAll.includes("/search?"), "block search query crawl traps");
  assert.deepEqual(rules[1].disallow, "/");
  assert.ok(Array.isArray(rules[1].userAgent) && rules[1].userAgent.includes("GPTBot"));
  assert.ok(!JSON.stringify(rules[1]).includes("OAI-SearchBot"));
});

test("Google News exclusions use a separate meta tag and leave articles eligible", async () => {
  const { pageMeta } = await import("../src/lib/seo");
  const hub = pageMeta({ title: "US News", path: "/us", noNewsIndex: true });
  assert.deepEqual(hub.other, { "googlebot-news": "noindex" });
  assert.equal((hub.robots as { index: boolean }).index, true);
  const article = pageMeta({ title: "A story", path: "/us/a-story" });
  assert.equal(article.other, undefined);
  assert.equal((article.robots as { index: boolean }).index, true);
});

test("unconfirmed authors and desk bylines do not emit Person structured data", () => {
  const unconfirmed = authorLd({ name: "samvanatta799", slug: "samvanatta799" });
  assert.equal(unconfirmed["@type"], "Organization");
  assert.equal(hasPublicAuthorProfile({ name: "samvanatta799", slug: "samvanatta799" }), false);

  const desk = authorLd({ name: "Staff Reporter", slug: "staff-reporter" });
  assert.equal(desk["@type"], "Organization");
  assert.equal(hasPublicAuthorProfile({ name: "Staff Reporter", slug: "staff-reporter" }), false);

  const wire = authorLd({ name: "Reuters", slug: "reuters" });
  assert.equal(wire["@type"], "Organization");
  assert.equal(wire.name, "Reuters");

  const reporter = authorLd({ name: "Mickal Dube", slug: "mickal-dube", title: "Senior Reporter" });
  assert.equal(reporter["@type"], "Person");
  assert.equal((reporter as { jobTitle?: string }).jobTitle, "Senior Reporter");
  assert.equal(hasPublicAuthorProfile({ name: "Mickal Dube", slug: "mickal-dube" }), true);
});

test("video duration, word count, paged titles, trust-page schema and org description are valid", () => {
  assert.equal(isoDuration("45"), "PT45S");
  assert.equal(isoDuration("4:12"), "PT4M12S");
  assert.equal(isoDuration("1:02:30"), "PT1H2M30S");
  assert.equal(isoDuration("0:00"), undefined);
  assert.equal(isoDuration("invalid"), undefined);

  assert.equal(markdownWordCount("![alt](https://example.com/a.jpg)\n\nHello **world** from [Harare](https://example.com)."), 4);
  assert.equal(pagedTitle("Latest News", 1), "Latest News");
  assert.equal(pagedTitle("Latest News", 3), "Latest News, Page 3");

  const org = organizationLd();
  assert.match(org.description, /Zimbabwe/);
  assert.match(org.description, /South Africa/);
  assert.match(org.description, /Africa/);

  const about = webPageLd({ type: "AboutPage", name: "About us", url: "https://reportfocusnews.com/about", description: "About Report Focus News." });
  assert.equal(about["@graph"][0]["@type"], "AboutPage");
  assert.equal(about["@graph"][1]["@type"], "BreadcrumbList");
});

test("inline markdown images include dimensions to prevent layout shift", () => {
  const html = renderMarkdown("![Parliament building](/media/photo.jpg)");
  assert.match(html, /width="1080"/);
  assert.match(html, /height="720"/);
  assert.match(html, /loading="lazy"/);
});

test("sections follow regional editorial order and tag acronyms preserve casing", () => {
  const ordered = orderSections([
    { slug: "us" },
    { slug: "custom-desk" },
    { slug: "africa" },
    { slug: "zimbabwe" },
    { slug: "south-africa" },
  ]);
  assert.deepEqual(
    ordered.map((c) => c.slug),
    ["zimbabwe", "south-africa", "africa", "us", "custom-desk"],
  );
  assert.equal(tagName("zanu pf"), "ZANU-PF");
  assert.equal(tagName("zanu-pf"), "ZANU-PF");
  assert.equal(tagName("saps"), "SAPS");
  assert.equal(tagName("cyril ramaphosa"), "Cyril Ramaphosa");
});

test("noindex pages never emit conflicting canonical links and 404 avoids duplicate robots", () => {
  const hidden = pageMeta({ title: "Demo", path: "/elections/south-africa-2026", noindex: true });
  assert.equal(hidden.alternates?.canonical, undefined);
  assert.deepEqual(hidden.robots, { index: false, follow: true });

  const indexed = pageMeta({ title: "Elections", path: "/elections/south-africa-2026" });
  assert.equal(indexed.alternates?.canonical, "/elections/south-africa-2026");

  assert.equal(NOT_FOUND_METADATA.robots, "");
});

test("JSON-LD graphs resolve @id entities, meet logo dimensions, and carry E-E-A-T policies", () => {
  assert.ok(PUBLISHER_LOGO.width >= 112 && PUBLISHER_LOGO.height >= 112);

  const org = organizationLd();
  assert.ok(org.ownershipFundingInfo);
  assert.ok(org.verificationFactCheckingPolicy);

  const about = webPageLd({ type: "AboutPage", name: "About us", url: "https://reportfocusnews.com/about", description: "About." });
  const aboutTypes = about["@graph"].map((n) => n["@type"]);
  assert.ok(aboutTypes.includes("WebSite"));
  assert.ok(aboutTypes.includes("NewsMediaOrganization"));

  const col = collectionLd({ name: "Zimbabwe News", url: "https://reportfocusnews.com/zimbabwe", stories: [] });
  const colTypes = col["@graph"].map((n) => n["@type"]);
  assert.ok(colTypes.includes("WebSite"));
  assert.ok(colTypes.includes("NewsMediaOrganization"));
});

test("markdown downgrades H1 to H2, paged descriptions differ, footer omits /login, and info pages have full descriptions", () => {
  const html = renderMarkdown("# Subhead inside body\n\nParagraph text.");
  assert.doesNotMatch(html, /<h1>/);
  assert.match(html, /<h2>Subhead inside body<\/h2>/);

  const base = "Independent reporting and analysis on Zimbabwe.";
  assert.equal(pagedDescription(base, 1), base);
  assert.match(pagedDescription(base, 2), /^Page 2 — /);

  assert.ok(!FOOTER_LINKS.help.some((l) => l.href === "/login"));

  for (const [slug, page] of Object.entries(INFO_PAGES)) {
    if (page.noindex) continue;
    assert.ok(page.description.length >= 90, `${slug} description too short (${page.description.length})`);
  }
});
