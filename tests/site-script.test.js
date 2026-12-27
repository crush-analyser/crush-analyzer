const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("the site's inline JavaScript parses before deployment", () => {
  const scripts = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)]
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
  assert.match(html, /<script\\s+src=["']premium-engine\\.js["']><\\/script>/i);
  assert.ok(fs.existsSync(path.join(root, "premium-engine.js")));
});
