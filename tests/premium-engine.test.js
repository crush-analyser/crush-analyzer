const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../premium-engine.js");

const groups = [
  ["Social media behaviour", 0.5],
  ["Messaging & Snapchat", 1],
  ["Conversation chemistry", 1.25],
  ["In-person behaviour", 1.5],
  ["Effort & mutual interest", 2]
];
const questions = groups.flatMap((g, gi) =>
  Array.from({ length: 6 }, (_, i) => ({ gi, i, q: g[0] + " question " + (i + 1) }))
);
const choices = [
  ["Often / consistently", 3],
  ["Sometimes", 2],
  ["Rarely", 1],
  ["Never, despite opportunities", 0],
  ["Not enough opportunity / not sure", null],
  ["Skipped", null]
];
const build = answers =>
  window.CrushPremium.buildPremiumReport(groups, questions, choices, answers);
const answersByCategory = values => values.flatMap(value => Array(6).fill(value));
const complete = value => answersByCategory([value, value, value, value, value]);

test("all consistently positive answers produce complete, encouraging evidence", () => {
  const report = build(complete(0));
  assert.equal(report.adequate, true);
  assert.equal(report.answered, 30);
  assert.equal(report.overall, 100);
  assert.equal(report.outlookTitle, "Mutual connection pattern");
  assert.match(report.crossContextTitle, /across several settings/i);
});

test("low effort is called out without claiming to know someone's feelings", () => {
  const report = build(answersByCategory([2, 2, 2, 2, 3]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Reciprocity deserves attention");
  assert.match(report.outlook, /carry the connection alone/i);
  assert.match(report.disclaimer, /cannot read minds/i);
});

test("high online activity and low in-person activity are not conflated", () => {
  const report = build(answersByCategory([0, 0, 2, 3, 3]));
  assert.ok(report.patterns.some(p => /online attention is ahead/i.test(p.title)));
  assert.match(report.avoidOverreading, /friendly, habitual or casual/i);
});

test("chemistry without effort is identified as a mixed signal", () => {
  const report = build(answersByCategory([2, 2, 0, 2, 3]));
  assert.ok(report.patterns.some(p => /good conversation, less evidence of follow-through/i.test(p.title)));
});

test("effort without chemistry is not labelled romantic interest", () => {
  const report = build(answersByCategory([2, 2, 3, 2, 0]));
  assert.ok(report.patterns.some(p => /effort is present, but chemistry is less clear/i.test(p.title)));
  assert.match(report.disclaimer, /cannot read minds/i);
});

test("not-sure and skipped answers are excluded from coverage and scoring", () => {
  const answers = complete(0);
  answers[0] = 4;
  answers[1] = 5;
  const report = build(answers);
  assert.equal(report.answered, 28);
  assert.equal(report.categories[0].answered, 4);
  assert.equal(report.categories[0].skipped, 2);
  assert.equal(report.overall, 100);
});

test("insufficient coverage withholds overall score and avoids negative inference", () => {
  const answers = Array(30).fill(4);
  [1, 2, 3, 4].forEach(gi => {
    for (let i = gi * 6; i < gi * 6 + 3; i++) answers[i] = 0;
  });
  const report = build(answers);
  assert.equal(report.answered, 12);
  assert.equal(report.adequate, false);
  assert.equal(report.overall, null);
  assert.equal(report.outlookTitle, "More information needed");
  assert.match(report.outlook, /Missing opportunity is not negative evidence/i);
});

test("a category with fewer than three scored answers has no category interpretation", () => {
  const answers = complete(2);
  answers[0] = 4;
  answers[1] = 4;
  answers[2] = 4;
  answers[3] = 4;
  const report = build(answers);
  assert.equal(report.categories[0].score, null);
  assert.equal(report.categories[0].band, "unknown");
  assert.match(report.categories[0].guidance, /at least 3/i);
});

test("face-to-face outlook matches the free assessment profile criteria", () => {
  const report = build(answersByCategory([1, 1, 0, 0, 1]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Face-to-face connection pattern");
});

test("digital-attention outlook requires enough social answers and limited in-person activity", () => {
  const report = build(answersByCategory([0, 0, 2, 3, 1]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Digital attention pattern");
});

test("cautious outlook is used when no more specific profile applies", () => {
  const report = build(answersByCategory([1, 2, 2, 2, 1]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Cautious connection pattern");
});

test("mutual-connection criteria take precedence over the broader face-to-face criteria", () => {
  const report = build(answersByCategory([2, 2, 1, 1, 0]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Mutual connection pattern");
});

test("digital-attention outlook is withheld when fewer than four social answers are scored", () => {
  const answers = answersByCategory([0, 0, 2, 3, 3]);
  answers[0] = 4;
  answers[1] = 4;
  answers[2] = 4;
  const report = build(answers);
  assert.equal(report.adequate, true);
  assert.equal(report.categories[0].answered, 3);
  assert.notEqual(report.outlookTitle, "Digital attention pattern");
});

test("realistic mixed answers produce balanced category readings and useful answer-level context", () => {
  const answers = Array.from({ length: 30 }, (_, i) => i % 6);
  const report = build(answers);
  assert.equal(report.adequate, true);
  assert.equal(report.answered, 20);
  assert.equal(report.overall, 50);
  assert.equal(report.outlookTitle, "Cautious connection pattern");
  assert.ok(report.categories.every(category => category.score === 50));
  assert.ok(report.answerInsights.some(item => item.type === "encouraging"));
  assert.ok(report.answerInsights.every(item => item.type === "encouraging"));
  assert.ok(report.keyGaps.some(item => item.alternativeExplanation && item.action));
  assert.ok(report.answerInsights.every(item => item.alternativeExplanation && item.action));
  assert.match(report.disclaimer, /cannot read minds/i);
});

test("strong digital activity with weak offline effort recommends direct evidence, not more online monitoring", () => {
  const report = build(answersByCategory([0, 1, 2, 3, 3]));
  assert.equal(report.adequate, true);
  assert.match(report.avoidOverreading, /likes, story views, streaks and quick reactions/i);
  assert.ok(report.nextSteps.some(step => /direct interaction beyond likes/i.test(step)));
  assert.match(report.invitation, /coffee sometime|one clear invitation/i);
});

test("overall indicator applies the published category weights rather than a simple average", () => {
  const report = build(answersByCategory([0, 3, 3, 3, 3]));
  assert.equal(report.adequate, true);
  assert.equal(report.categories[0].score, 100);
  assert.equal(report.categories[1].score, 0);
  assert.equal(report.categories[4].score, 0);
  assert.equal(report.overall, 8);
});

test("not-sure answers do not create caution insights or count as missed behaviour", () => {
  const answers = complete(0);
  for (let i = 0; i < 6; i++) answers[i] = 4;
  const report = build(answers);
  assert.equal(report.categories[0].score, null);
  assert.equal(report.categories[0].answered, 0);
  assert.equal(report.categories[0].skipped, 6);
  assert.ok(!report.keyGaps.some(item => item.category === "Social media behaviour"));
  assert.match(report.interpretationRules.join(" "), /Missing opportunity is unknown, not negative evidence/i);
});


test("fewer than three social answers are excluded from the weighted overall indicator", () => {
  const answers = answersByCategory([0, 3, 3, 3, 3]);
  answers[2] = 4;
  answers[3] = 4;
  const report = build(answers);
  assert.equal(report.categories[0].answered, 4);
  assert.equal(report.categories[0].score, 100);
  assert.equal(report.overall, 8);
  answers[0] = 4;
  answers[1] = 4;
  const limitedSocial = build(answers);
  assert.equal(limitedSocial.categories[0].answered, 2);
  assert.equal(limitedSocial.categories[0].score, null);
  assert.equal(limitedSocial.overall, 0);
});


test("Premium highlights prioritize reciprocal and in-person behaviour over passive digital signals", () => {
  const report = build(complete(0));
  assert.equal(report.answerInsights.length, 3);
  assert.ok(report.answerInsights.every(item => item.evidenceLabel === "Reciprocal effort"));
  assert.deepEqual(
    report.answerInsights.map(item => item.evidenceRank),
    [...report.answerInsights.map(item => item.evidenceRank)].sort((a, b) => b - a)
  );
  assert.ok(report.answerInsights.every(item => /do not prove romantic intent/i.test(item.evidenceContext)));
});


test("Premium narrative synthesizes the strongest answers and the main tension", () => {
  const report = build(answersByCategory([0, 2, 2, 3, 1]));
  assert.match(report.story.title, /online attention is not yet matched/i);
  assert.match(report.story.evidence, /reciprocal effort|making time|follow-through/i);
  assert.match(report.story.caution, /point to keep in perspective/i);
  assert.match(report.story.interpretation, /too early to treat likes/i);
});

test("Premium narrative withholds a firm story when coverage is incomplete", () => {
  const answers = Array(30).fill(4);
  [1, 2, 3, 4].forEach(gi => {
    for (let i = gi * 6; i < gi * 6 + 3; i++) answers[i] = 0;
  });
  const report = build(answers);
  assert.equal(report.adequate, false);
  assert.match(report.story.title, /picture is still incomplete/i);
  assert.match(report.story.opening, /not enough coverage/i);
});


test("warmth with weak planning or follow-through is described as a mixed signal", () => {
  const answers = complete(0);
  answers[25] = 3; // Plans are rarely turned into something concrete.
  answers[26] = 2; // Follow-through is inconsistent.
  const report = build(answers);
  const pattern = report.patterns.find(item => /warmth is present/i.test(item.title));
  assert.ok(pattern);
  assert.match(pattern.detail, /care or consideration.*often/i);
  assert.match(report.story.title, /warmth, but consistency/i);
  assert.match(pattern.detail, /plans|follow through/i);
});

test("conversation engagement without spontaneous initiation gets its own explanation", () => {
  const answers = complete(0);
  answers[6] = 2; // Rarely starts conversations.
  answers[7] = 0; // Often keeps conversations going.
  answers[8] = 0; // Often asks questions.
  const report = build(answers);
  const pattern = report.patterns.find(item => /engage once a conversation starts/i.test(item.title));
  assert.ok(pattern);
  assert.match(pattern.detail, /start conversations rarely/i);
  assert.match(report.story.title, /engage with you/i);
});


test("Premium gives a respectful response guide for yes, alternatives, vague replies and no", () => {
  const report = build(complete(0));
  assert.equal(report.responseGuide.length, 4);
  assert.match(report.responseGuide[0].meaning, /positive sign/i);
  assert.match(report.responseGuide[1].meaning, /suggest another time|genuine alternative/i);
  assert.match(report.responseGuide[2].response, /leave the door open once/i);
  assert.match(report.responseGuide[3].response, /Respect it/i);
  assert.match(report.responseGuide[3].response, /do not keep pressing/i);
});


test("Premium does not label someone shy when engagement is present but initiative is lower", () => {
  const answers = answersByCategory([0, 2, 0, 0, 2]);
  // Messaging and practical effort are less frequent, while conversation and in-person engagement remain high.
  const report = build(answers);
  assert.match(report.socialStyleReading.title, /engagement is clearer than initiative/i);
  assert.match(report.socialStyleReading.detail, /cannot distinguish those explanations/i);
  assert.match(report.socialStyleReading.detail, /cannot.*establish shyness/i);
  assert.match(report.socialStyleReading.whatWouldClarify, /one clear|invitation|follow through/i);
});

test("Premium describes low reciprocity across settings without claiming to know the reason", () => {
  const report = build(answersByCategory([2, 2, 2, 3, 3]));
  assert.match(report.socialStyleReading.title, /limited reported reciprocity/i);
  assert.match(report.socialStyleReading.detail, /does not reveal the reason/i);
  assert.match(report.socialStyleReading.whatWouldClarify, /step back/i);
});

test("Premium can recognize engagement and effort without calling it romantic intent", () => {
  const report = build(answersByCategory([2, 0, 0, 0, 0]));
  assert.match(report.socialStyleReading.title, /engagement and practical effort/i);
  assert.match(report.socialStyleReading.detail, /cannot tell you whether the motive is romantic/i);
});



test("low social-media activity does not erase stronger face-to-face evidence", () => {
  const report = build(answersByCategory([3, 1, 1, 0, 1]));
  assert.equal(report.adequate, true);
  assert.equal(report.outlookTitle, "Face-to-face connection pattern");
  assert.match(report.story.title, /stronger signs appear away from social media/i);
  assert.ok(report.patterns.some(item => /connection looks stronger offline/i.test(item.title)));
  assert.match(report.avoidOverreading, /people use social platforms very differently|repeated pattern/i);
});

test("incomplete coverage can show supported category insights without an overall verdict", () => {
  const answers = Array(30).fill(4);
  // Three answered observations in each core category, but fewer than 20 overall.
  [1, 2, 3, 4].forEach(gi => {
    for (let i = gi * 6; i < gi * 6 + 3; i++) answers[i] = 0;
  });
  const report = build(answers);
  assert.equal(report.adequate, false);
  assert.equal(report.overall, null);
  assert.equal(report.categories[1].score, 100);
  assert.equal(report.categories[4].score, 100);
  assert.match(report.story.title, /picture is still incomplete/i);
  assert.match(report.clarifyingFocus, /do not manufacture tests or monitor/i);
});

test("frequency labels do not imply that sometimes means often", () => {
  const report = build(answersByCategory([1, 1, 1, 1, 1]));
  assert.equal(report.categories[1].score, 67);
  assert.equal(report.categories[1].bandLabel, "More frequently reported");
  assert.match(report.categories[1].scoreMeaning, /scaled average of your answers/i);
  assert.match(report.categories[1].scoreMeaning, /not a literal percentage/i);
  assert.match(report.interpretationRules.join(" "), /0–100 frequency index/i);
  assert.match(report.interpretationRules.join(" "), /literal percentages of occasions/i);
});

test("Premium report invariants hold across a broad set of answer combinations", () => {
  // Deterministic pseudo-random coverage keeps this regression test reproducible.
  let seed = 731942;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return seed % 6;
  };
  for (let sample = 0; sample < 600; sample++) {
    const answers = Array.from({ length: 30 }, next);
    const report = build(answers);
    const expectedAnswered = answers.filter(value => value < 4).length;
    assert.equal(report.answered, expectedAnswered);
    assert.equal(report.adequate, expectedAnswered >= 20 &&
      [1, 2, 3, 4].every(gi => answers.slice(gi * 6, gi * 6 + 6).filter(value => value < 4).length >= 3));
    assert.equal(report.overall === null, !report.adequate);
    assert.ok(report.overall === null || (report.overall >= 0 && report.overall <= 100));
    report.categories.forEach((category, gi) => {
      const categoryAnswers = answers.slice(gi * 6, gi * 6 + 6);
      assert.equal(category.answered, categoryAnswers.filter(value => value < 4).length);
      assert.equal(category.skipped, categoryAnswers.filter(value => value >= 4).length);
      assert.equal(category.score === null, category.answered < 3);
      assert.ok(category.score === null || (category.score >= 0 && category.score <= 100));
    });
    assert.ok(report.answerInsights.every(item => item.value >= 2));
    assert.ok(report.keyGaps.every(item => item.value <= 1));
    assert.match(report.disclaimer, /cannot read minds/i);
  }
});

test("Premium interpretation explains that category scores are frequency indices", () => {
  const report = build(complete(1));
  assert.match(report.interpretationRules.join(" "), /0–100 frequency indices/);
  assert.doesNotMatch(report.interpretationRules[0], /Category percentages/);
});
