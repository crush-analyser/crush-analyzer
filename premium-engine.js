/* Crush Analyzer Premium report engine.
   Deterministic interpretation of self-reported behaviour; no mind-reading or probability claims. */
(function (root) {
  "use strict";
  const strongHints = ["start conversations", "ask you questions", "curiosity", "remember personal details", "make time", "actual plan", "follow through", "effort to maintain"];
  const weakHints = ["react to your stories", "engage with things you share", "online attention"];
  const pct = (sum, n) => n ? Math.round(sum / (n * 3) * 100) : null;

  function buildPremiumReport(groups, questions, choices, answers) {
    const categories = groups.map((g, gi) => {
      let sum = 0, n = 0;
      const items = [];
      questions.forEach((q, qi) => {
        if (q.gi !== gi || answers[qi] === undefined) return;
        const value = choices[answers[qi]] && choices[answers[qi]][1];
        if (value === null || value === undefined) return;
        sum += value; n++;
        items.push({ question: q.q, value });
      });
      return { name: g[0], weight: g[1], score: pct(sum, n), answered: n, items };
    });
    const answered = categories.reduce((a, c) => a + c.answered, 0);
    const adequate = answered >= 20 && [1,2,3,4].every(i => categories[i].answered >= 3);
    const totalWeight = categories.reduce((a,c) => a + (c.score === null ? 0 : c.weight), 0);
    const overall = totalWeight ? Math.round(categories.reduce((a,c) => a + (c.score === null ? 0 : c.score*c.weight),0) / totalWeight) : null;
    const positives = [], cautions = [];
    categories.forEach(c => c.items.forEach(item => {
      const q = item.question.toLowerCase();
      if (strongHints.some(h => q.includes(h))) {
        if (item.value >= 2) positives.push({title:"A meaningful effort signal", detail:item.question + " Your answer suggests this happens " + (item.value === 3 ? "consistently." : "sometimes.")});
        if (item.value <= 1) cautions.push({title:"A possible gap in reciprocity", detail:item.question + " This matters most if there have been genuine opportunities."});
      } else if (weakHints.some(h => q.includes(h)) && item.value >= 2) {
        positives.push({title:"Some online attention", detail:item.question + " Positive, but weaker evidence than direct effort or follow-through."});
      }
    }));
    const s = categories.map(c => c.score);
    const [online, messaging, chemistry, inPerson, effort] = s;
    const patterns = [];
    if (online !== null && online >= 60 && inPerson !== null && inPerson < 40)
      patterns.push({title:"Online attention is stronger than in-person connection", detail:"Online engagement may be friendly or habitual. Look for whether it develops into real interaction."});
    if (inPerson !== null && inPerson >= 60 && online !== null && online < 40)
      patterns.push({title:"The connection appears stronger offline", detail:"Limited social-media activity does not cancel out positive face-to-face behaviour. People use social platforms differently."});
    if (chemistry !== null && chemistry >= 60 && effort !== null && effort < 40)
      patterns.push({title:"Good chemistry, limited follow-through", detail:"Enjoyable conversations can be genuine without showing readiness to build something. Watch whether warmth is matched by action."});
    const knownCore = [messaging, chemistry, inPerson, effort].filter(v => v !== null);
    if (knownCore.length >= 3 && Math.max(...knownCore)-Math.min(...knownCore) >= 40)
      patterns.push({title:"Mixed signals across situations", detail:"Some settings look more positive than others. Context, shyness, opportunity and communication habits may explain the difference."});
    let outlookTitle = "Still developing";
    let outlook = "There is not yet a consistent enough pattern to draw a firm conclusion. A small, respectful step can help clarify whether effort is returned.";
    if (!adequate) {
      outlookTitle = "More information needed";
      outlook = "There are too few answered observations for a responsible overall interpretation. Missing opportunity is not negative evidence.";
    } else if (effort < 35) {
      outlookTitle = "Reciprocity is the main question";
      outlook = "The clearest gap is mutual effort. Avoid carrying the connection alone; leave room for them to initiate and follow through.";
    } else if (effort >= 65 && chemistry >= 50 && (messaging >= 45 || inPerson >= 50)) {
      outlookTitle = "Several encouraging signs";
      outlook = "The answers suggest some combination of connection and reciprocal effort. That is encouraging, but it cannot establish romantic intent.";
    } else if (chemistry >= 60 && inPerson >= 60) {
      outlookTitle = "Promising in-person connection";
      outlook = "Conversation and face-to-face interaction are the strongest areas. A low-pressure invitation may clarify whether the connection extends beyond friendship.";
    }
    const nextSteps = [];
    if (!adequate) nextSteps.push("Treat unanswered areas as unknown. Do not fill gaps with assumptions.");
    if (effort !== null && effort < 45) nextSteps.push("Pause before increasing your effort. Give them a natural chance to initiate or suggest a plan.");
    if (inPerson !== null && inPerson >= 50) nextSteps.push("Build on a comfortable in-person moment with a natural conversation or simple invitation.");
    if (messaging !== null && messaging >= 50) nextSteps.push("Match their conversational energy. You do not need to keep every chat alive yourself.");
    if (online !== null && online >= 60 && (inPerson === null || inPerson < 50)) nextSteps.push("Look for direct interaction beyond likes, views and reactions.");
    if (!nextSteps.length) nextSteps.push("Choose one small, respectful step that feels authentic, then notice whether effort is returned.");
    const unique = list => list.filter((x,i,a) => a.findIndex(y => y.title===x.title && y.detail===x.detail)===i).slice(0,5);
    return {
      adequate, answered, overall: adequate ? overall : null, outlookTitle, outlook,
      categories, positives:unique(positives), cautions:unique(cautions), patterns,
      strongestCategory: categories.filter(c=>c.score!==null).sort((a,b)=>b.score-a.score)[0] || null,
      weakestCategory: categories.filter(c=>c.score!==null).sort((a,b)=>a.score-b.score)[0] || null,
      nextSteps,
      disclaimer:"This report organizes self-reported observations. It cannot read minds, establish romantic intent, or calculate the probability that someone likes you. Context, culture, personality, shyness and opportunity all matter."
    };
  }
  root.CrushPremium = Object.freeze({ buildPremiumReport });
})(typeof window !== "undefined" ? window : this);
