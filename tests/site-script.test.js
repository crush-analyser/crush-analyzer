const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("the site's inline JavaScript parses before deployment", () => {
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1].trim())
    .filter(Boolean);
  assert.ok(scripts.length > 0, "expected an inline application script");
  scripts.forEach((source, index) => {
    assert.doesNotThrow(
      () => new vm.Script(source, { filename: "index.html inline script " + (index + 1) }),
      "inline script " + (index + 1) + " should be valid JavaScript"
    );
  });
});

test("the Premium engine is loaded by the page", () => {
  assert.match(html, /<script\s+src=["']premium-engine\.js["']><\/script>/i);
  assert.ok(fs.existsSync(path.join(root, "premium-engine.js")));
});


test("Premium report navigation targets match generated section IDs", () => {
  const expectedTitles = [
    "Your snapshot",
    "Category deep dive",
    "A closer look at your answers",
    "A practical next step",
    "How to read their response"
  ];
  const slug = title => "premium-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const links = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  expectedTitles.forEach(title => {
    assert.ok(links.includes(slug(title)), "missing navigation link for " + title);
  });
  assert.match(html, /id="premium-['"]\+String\(title\)\.toLowerCase\(\)/);
});


test("assessment view changes move keyboard focus to the new content", () => {
  assert.match(html, /id="question" tabindex="-1" aria-live="polite"/);
  assert.match(html, /id="answers" role="radiogroup" aria-labelledby="question"/);
  assert.match(html, /id="profile" tabindex="-1"/);
  assert.match(html, /show\("results"\);\$\("profile"\)\.focus\(\)/);
  assert.match(html, /show\("quiz"\);render\(\);\$\("question"\)\.focus\(\)/);
});


test("keyboard focus follows the question when moving forward, back or skipping", () => {
  assert.match(html, /\$\("next"\)\.textContent=index===29\?"See my results →":"Continue →";\$\("question"\)\.focus\(\)/);
  assert.match(html, /\$\("back"\)\.onclick=\(\)=>\{if\(index>0\)\{index--;render\(\)\}\}/);
  assert.match(html, /\$\("skip"\)\.onclick=\(\)=>\{answers\[index\]=5;if\(index<29\)\{index\+\+;render\(\)\}else results\(\)\}/);
});

test("copy buttons support a fallback when the Clipboard API is unavailable", () => {
  assert.match(html, /async function copyText\(text\)/);
  assert.match(html, /navigator\.clipboard&&window\.isSecureContext/);
  assert.match(html, /document\.execCommand\("copy"\)/);
  assert.match(html, /copyForButton\(\$\("copy"\),window\.summary\)/);
  assert.match(html, /copyForButton\(\$\("premiumCopy"\),window\.premiumSummary\)/);
});


test("developer contact is available from the footer and Premium report", () => {
  const contactLinks = [...html.matchAll(/href="mailto:anderorrabesh@gmail\.com\?subject=[^"]+"/g)];
  assert.equal(contactLinks.length, 2);
  assert.match(html, /Contact the developer/);
  assert.match(html, /Premium%20Report%20Feedback/);
  assert.match(html, /Crush%20Analyzer%20%E2%80%93%20Feedback/);
});

test("Premium preview is clearly described as free and non-purchasable", () => {
  assert.match(html, /View Premium report preview/);
  assert.match(html, /Premium report · free preview/);
  assert.match(html, /free preview of the report format\. No purchase or payment is involved/);
  assert.doesNotMatch(html, /private preview|not yet behind a purchase gate/i);
});

test("Premium overall indicator is withheld whenever coverage is insufficient", () => {
  assert.match(html, /!report\\.adequate\\|\\|report\\.overall===null\\?"Withheld — more answers needed"/);
  assert.match(html, /const scoreLabel=!report\\.adequate\\|\\|report\\.overall===null\\?"Not enough evidence"/);
});

test("Premium report includes a preparation date in the view and copied text", () => {
  assert.match(html, /const preparedOn=new Date\(\)\.toLocaleDateString/);
  assert.match(html, /Prepared on "\+preparedOn\+"/);
  assert.match(html, /premiumReportText\(report,preparedOn\)/);
  assert.match(html, /COMMUNICATION STYLE & RECIPROCITY/);
  assert.doesNotMatch(html, /RESERVED STYLE OR LIMITED RECIPROCITY/);
});

test("Premium report can be printed or saved as a PDF", () => {
  assert.match(html, /id="premiumPrint">Print \/ save as PDF/);
  assert.match(html, /\$\("premiumPrint"\)\.onclick=\(\)=>window\.print\(\)/);
  assert.match(html, /@media print\{/);
  assert.match(html, /#premiumReport:not\(\.hidden\)\{display:block!important/);
  assert.match(html, /#premiumReport>\.actions\{display:none!important\}/);
});

test("Premium category summaries label scores as indices, not percentages", () => {
  assert.match(html, /c\.score===null\?"Not enough answers":c\.score\+"\/100 frequency index/);
  assert.doesNotMatch(html, /c\.score\+"% reported frequency/);
});


test("mobile layout gives assessment and report actions clear tap targets", () => {
  assert.match(html, /#quiz \.actions\{display:grid;grid-template-columns:1fr 1fr\}/);
  assert.match(html, /#quiz #skip\{grid-column:1\/-1;width:100%\}/);
  assert.match(html, /#results \.actions,#premiumReport>\.actions\{display:grid;grid-template-columns:1fr\}/);
  assert.match(html, /\.premium-nav\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(html, /\.hero \.btn\{width:100%;min-height:48px\}/);
});
