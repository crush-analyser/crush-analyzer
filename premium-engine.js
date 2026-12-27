/* Crush Analyzer Premium report engine.
   Evidence-led interpretation of self-reported behaviour. Never estimates attraction probability. */
(function (root) {
  "use strict";

  const answerLabels = ["Often / consistently", "Sometimes", "Rarely", "Never, despite opportunities", "Not enough opportunity / not sure", "Skipped"];
  const clamp = n => Math.max(0, Math.min(100, n));
  const scorePct = (sum, count) => count ? Math.round(sum / (count * 3) * 100) : null;

  const categoryGuidance = [
    {
      high: "There is a noticeable pattern of online engagement. Treat it as an opening for interaction, not proof of romantic interest.",
      mid: "Online engagement appears occasional or uneven. Social-media habits vary widely, so avoid reading too much into views, likes or reactions.",
      low: "There is relatively little online engagement in the answers. That is weak evidence on its own; some people rarely interact on social platforms.",
      focus: "Look for whether online interaction leads to a real conversation or shared plan."
    },
    {
      high: "They appear to contribute to conversations through initiation, follow-up or keeping the exchange going. That is more informative than reply speed alone.",
      mid: "Messaging effort looks mixed. Notice whether both people initiate and whether conversations have room to end naturally.",
      low: "You may be carrying more of the messaging. Give the other person room to initiate rather than repeatedly restarting the conversation.",
      focus: "Try matching their level of effort for a little while and see whether they also reach out."
    },
    {
      high: "There are signs of conversational engagement, curiosity or shared humour. Enjoyable chemistry matters, though it can also exist in friendship.",
      mid: "Some conversations seem to flow, while other moments may feel less connected. Look at the pattern over time rather than one great chat.",
      low: "The answers show limited conversational connection so far. That may reflect unfamiliarity, nerves or simply not having had the right opportunity.",
      focus: "Choose a relaxed topic you both genuinely enjoy and see whether curiosity and questions go both ways."
    },
    {
      high: "Face-to-face interactions appear to be a relative strength. Repeatedly choosing to spend time together is more useful evidence than isolated eye contact.",
      mid: "In-person signals are mixed or situational. Group settings, confidence and personality can change how people behave.",
      low: "There are few clear in-person signs in the answers. If you have rarely had a chance to interact one-on-one, this area may simply be unknown.",
      focus: "Create one natural, low-pressure opportunity to talk in person, if the situation makes that comfortable."
    },
    {
      high: "Mutual effort and follow-through appear to be strengths. Consistent actions over time are among the most useful signs of reciprocity.",
      mid: "Effort is present but not consistently clear. Pay attention to whether plans, care and initiative are shared rather than relying on promises.",
      low: "Reciprocity is the biggest area to watch. Avoid doing all the work; a connection should leave room for both people to contribute.",
      focus: "Make one clear, low-pressure invitation if appropriate, then let their response and follow-through speak for themselves."
    }
  ];


  function explainAnswer(categoryIndex, item) {
    const explanations = [
      ["Online interaction can show that they notice you or enjoy keeping a light connection. It matters more when it is personal and leads to direct conversation.", "People use social platforms very differently. Low activity may reflect their habits, while occasional reactions can be friendly rather than romantic.", "Notice whether online interaction turns into a genuine exchange; views, likes and streaks are not proof by themselves."],
      ["Initiating, asking follow-up questions and returning to a conversation takes active effort. A repeated pattern matters more than reply speed.", "A quieter messaging pattern may reflect communication style, busyness or uncertainty. If you always restart conversations, make room for them to reach out.", "Try not to carry every conversation. Leave a natural opening for them to initiate."],
      ["Curiosity, remembered details and shared humour can show that someone is engaged with you as an individual. Friendship can include these too.", "Conversation can feel uneven when people are shy, distracted or still getting comfortable. A quiet moment is not a verdict.", "Choose a topic you both enjoy and notice whether curiosity and personal sharing move in both directions."],
      ["Choosing to approach you, spend time near you or create one-on-one moments involves more than passive online attention. Repeated behaviour is the useful part.", "Body language and group behaviour are easy to misinterpret. Shyness, culture and the setting can affect how someone acts.", "Look for comfortable, repeated opportunities to talk rather than relying on eye contact or one interaction."],
      ["Making time, helping plans happen and following through are practical signs of reciprocity. Consistent actions tell you more than vague hints.", "A low answer can mean the connection is not being matched with equal effort. Circumstances matter, but you should not have to do all the work indefinitely.", "Offer one clear, reasonable opportunity if you want to, then give them room to respond and contribute."]
    ];
    const x = explanations[categoryIndex] || explanations[0];
    const answerRead = item.value === 3 ? "You reported this happening often or consistently." :
      item.value === 2 ? "You reported this happening sometimes; treat it as a developing pattern." :
      item.value === 1 ? "You reported this happening rarely, even if there have been chances." :
      "You reported that this has not happened despite opportunities.";
    return { answerRead, whyItMatters: x[0], alternativeExplanation: x[1], action: x[2] };
  }

  function buildPremiumReport(groups, questions, choices, answers) {
    const categories = groups.map((g, gi) => {
      let sum = 0, answered = 0, skipped = 0;
      const items = [];
      questions.forEach((q, qi) => {
        if (q.gi !== gi || answers[qi] === undefined) return;
        const choice = choices[answers[qi]];
        const value = choice ? choice[1] : null;
        if (value === null || value === undefined) { skipped++; return; }
        sum += value;
        answered++;
        items.push({
          question: q.q,
          answer: answerLabels[answers[qi]] || "Answered",
          value,
          questionIndex: q.i
        });
      });
      const rawScore = scorePct(sum, answered);
      // Show category-level interpretation only after at least half the category is answered.
      const score = answered >= 3 ? rawScore : null;
      const band = score === null ? "unknown" : score >= 65 ? "frequent" : score >= 35 ? "mixed" : "less-frequent";
      const bandLabel = score === null ? "Not enough answers" : score >= 65 ? "More frequently reported" : score >= 35 ? "Mixed pattern" : "Less frequently reported";
      const scoreMeaning = score === null
        ? "Answer at least 3 questions in this category before interpreting its pattern."
        : score >= 65
          ? "This index is a scaled average of your answers: higher values mean the listed behaviours were reported more often. It is not a literal percentage of occasions or a measure of romantic intent."
          : score >= 35
            ? "This scaled average falls in the middle guide band: some behaviours appear, while others are less consistent. It is not a literal percentage of occasions."
            : "This scaled average falls in the lower guide band. It is only meaningful if there were genuine opportunities for the behaviours to happen; it is not a literal percentage of occasions.";
      const guidance = score === null ? "At least 3 of the 6 questions are needed for a useful category-level reading. Missing opportunity is not a negative signal." :
        categoryGuidance[gi][score >= 65 ? "high" : score >= 35 ? "mid" : "low"];
      return { name: g[0], weight: g[1], score, rawScore, answered, skipped, items, band, bandLabel, scoreMeaning, guidance, focus: categoryGuidance[gi].focus };
    });

    const answered = categories.reduce((n, c) => n + c.answered, 0);
    const coreCoverage = [1, 2, 3, 4].map(i => ({ name: categories[i].name, answered: categories[i].answered, required: 3 }));
    const adequate = answered >= 20 && coreCoverage.every(c => c.answered >= c.required);
    // Only include categories with enough answers to support a category-level reading.
    const allWeight = categories.reduce((n, c) => n + (c.score === null ? 0 : c.weight), 0);
    const overall = allWeight ? Math.round(categories.reduce((n, c) => n + (c.score === null ? 0 : c.score * c.weight), 0) / allWeight) : null;
    // Compare categories only when at least half their questions were answered.
    const ranked = categories.filter(c => c.score !== null && c.answered >= 3).slice().sort((a, b) => b.score - a.score);
    const strongestCategory = ranked[0] || null;
    // The weakest area should emphasize the four core categories, not low-weight social activity.
    const coreRanked = ranked.filter(c => [categories[1].name, categories[2].name, categories[3].name, categories[4].name].includes(c.name));
    const weakestCategory = coreRanked.length ? coreRanked[coreRanked.length - 1] : null;

    const encouraging = [];
    const gaps = [];
    categories.forEach((c, gi) => c.items.forEach(item => {
      const importance = gi >= 3 ? "More meaningful behaviour" : gi === 2 ? "Connection signal" : gi === 1 ? "Conversation signal" : "Light digital signal";
      if (item.value >= 2) encouraging.push({
        category: c.name, question: item.question, answer: item.answer, value: item.value,
        importance, strength: gi >= 3 ? 3 : gi === 2 ? 2 : 1,
        ...explainAnswer(gi, item)
      });
      if (item.value <= 1) gaps.push({
        category: c.name, question: item.question, answer: item.answer, value: item.value,
        ...explainAnswer(gi, item),
        context: item.value === 0 ? "You selected never despite opportunities." : "You selected rarely; consider how often a genuine opportunity has existed."
      });
    }));
    // Rank highlights by the kind of behaviour they describe, not just answer frequency.
    // Direct effort and in-person choices generally carry more context than passive digital activity.
    const evidenceRank = [0, 1, 2, 3, 4];
    const evidenceLabels = [
      "Light digital signal",
      "Conversation effort",
      "Connection signal",
      "In-person behaviour",
      "Reciprocal effort"
    ];
    const evidenceContext = [
      "This is a low-context signal: it can reflect ordinary social-media habits or friendliness.",
      "This shows some active communication, but messaging style and circumstances vary.",
      "This can show personal engagement or chemistry, which can also occur in friendship.",
      "Repeated voluntary in-person interaction is more informative than passive online attention, though setting and personality still matter.",
      "Making time, initiating and following through are among the clearest behavioural signs of reciprocity; they still do not prove romantic intent."
    ];
    encouraging.forEach(item => {
      const categoryIndex = categories.findIndex(c => c.name === item.category);
      item.evidenceRank = evidenceRank[categoryIndex] ?? 0;
      item.evidenceLabel = evidenceLabels[categoryIndex] ?? evidenceLabels[0];
      item.evidenceContext = evidenceContext[categoryIndex] ?? evidenceContext[0];
    });
    encouraging.sort((a, b) => b.evidenceRank - a.evidenceRank || b.value - a.value);
    gaps.sort((a, b) => a.value - b.value);
    const topEncouraging = encouraging.slice(0, 4);
    const keyGaps = gaps.slice(0, 4);

    const [online, messaging, chemistry, inPerson, effort] = categories.map(c => c.score);
    const patterns = [];
    const effortItems = categories[4].items;
    const effortAnswer = questionIndex => effortItems.find(item => item.questionIndex === questionIndex) || null;
    const careSignal = effortAnswer(3);
    const planningSignal = effortAnswer(1);
    const followThroughSignal = effortAnswer(2);
    const practicalSignals = [planningSignal, followThroughSignal].filter(Boolean);
    const warmthWithoutConsistency = !!(careSignal && careSignal.value >= 2 &&
      practicalSignals.length >= 1 && practicalSignals.some(item => item.value <= 1));
    const messagingItems = categories[1].items;
    const startsChats = messagingItems.find(item => item.questionIndex === 0) || null;
    const sustainsChats = [1, 2].map(i => messagingItems.find(item => item.questionIndex === i)).filter(Boolean);
    const conversationWithoutInitiation = !!(startsChats && startsChats.value <= 1 &&
      sustainsChats.length >= 1 && sustainsChats.some(item => item.value >= 2));
    const coreNames = [categories[1].name, categories[2].name, categories[3].name, categories[4].name];
    const coreReported = categories.filter(c => coreNames.includes(c.name) && c.score !== null);
    const coreFrequent = coreReported.filter(c => c.score >= 65);
    const coreMixed = coreReported.filter(c => c.score >= 35 && c.score < 65);
    const coreLow = coreReported.filter(c => c.score < 35);
    let crossContextTitle = "Not enough core-category coverage";
    let crossContextDetail = "Answer at least 3 questions in each core category to see whether the reported behaviours appear across different settings.";
    if (coreReported.length === 4) {
      if (coreFrequent.length >= 3) {
        crossContextTitle = "Encouraging behaviours appear across several settings";
        crossContextDetail = "Frequent reported behaviours appear in " + coreFrequent.map(c => c.name).join(", ") + ". A pattern across settings is more informative than one isolated signal, but it still does not establish romantic intent.";
      } else if (coreFrequent.length === 0 && coreMixed.length >= 2) {
        crossContextTitle = "The picture is mixed across settings";
        crossContextDetail = "No core category falls in the higher-frequency band. Some behaviours may still be present, but the answers do not show a consistently more-frequent pattern across settings.";
      } else if (coreLow.length >= 2) {
        crossContextTitle = "Several core areas have limited reported behaviours";
        crossContextDetail = "The answers show less frequent behaviours in " + coreLow.map(c => c.name).join(", ") + ". Consider whether there were genuine opportunities in those areas before drawing conclusions.";
      } else {
        crossContextTitle = "The pattern is uneven across settings";
        crossContextDetail = "Some core areas appear more active than others. This can reflect context, personality, shyness or different communication habits; it is worth looking at the specific situations rather than forcing one overall story.";
      }
    } else if (coreReported.length >= 2) {
      crossContextTitle = "Partial cross-context picture";
      crossContextDetail = "There is enough information to compare some core areas, but not all four. Treat this as a partial picture rather than a complete pattern.";
    }
    if (online !== null && online >= 60 && inPerson !== null && inPerson < 40)
      patterns.push({ title: "Online attention is ahead of in-person connection", detail: "Likes, views and reactions can be friendly or habitual. The useful next question is whether that attention develops into direct conversation or time together." });
    if (inPerson !== null && inPerson >= 60 && online !== null && online < 40)
      patterns.push({ title: "The connection looks stronger offline", detail: "Low social-media activity does not cancel out face-to-face warmth. Different people use social platforms very differently." });
    if (chemistry !== null && chemistry >= 60 && effort !== null && effort < 40)
      patterns.push({ title: "Good conversation, less evidence of follow-through", detail: "Enjoyable chemistry can be genuine without showing readiness to build a closer connection. Watch whether warmth is matched by initiative and action." });
    if (effort !== null && effort >= 60 && chemistry !== null && chemistry < 40)
      patterns.push({ title: "Effort is present, but chemistry is less clear", detail: "Someone can be considerate or reliable without necessarily feeling romantic chemistry. Give the connection room to develop without forcing a label." });
    if (warmthWithoutConsistency) {
      const lowPractical = practicalSignals.filter(item => item.value <= 1).map(item => item.question.toLowerCase());
      patterns.push({
        title: "Warmth is present, but practical follow-through is uneven",
        detail: "You reported care or consideration " + careSignal.answer.toLowerCase() + ", while " + lowPractical.join(" and ") + " was reported less often. Someone can be genuinely warm and still be unsure, busy or unavailable; the clearest thing to watch is whether plans become real and effort is shared over time."
      });
    }
    if (conversationWithoutInitiation) {
      const positiveSustaining = sustainsChats.filter(item => item.value >= 2).map(item => item.question.toLowerCase());
      patterns.push({
        title: "They may engage once a conversation starts more than they initiate it",
        detail: "You reported that they start conversations " + startsChats.answer.toLowerCase() + ", while " + positiveSustaining.join(" and ") + " was reported more often. This can reflect a reserved communication style, but it is still useful to notice whether they sometimes take the first step without prompting."
      });
    }
    const core = [messaging, chemistry, inPerson, effort].filter(v => v !== null);
    if (core.length >= 3 && Math.max(...core) - Math.min(...core) >= 40)
      patterns.push({ title: "Different settings show different levels of connection", detail: "This can happen because of shyness, group dynamics, busy schedules, communication style or limited opportunity. Look for repeated behaviour in comparable situations." });

    let outlookTitle = "Still developing";
    let outlook = "The answers show some observations, but not a consistent enough pattern for a firm interpretation. A small, respectful step can help clarify whether interest and effort are mutual.";
    if (!adequate) {
      outlookTitle = "More information needed";
      outlook = "There are too few answered observations for a responsible overall interpretation. The report can still show individual patterns, but the overall indicator is withheld. Missing opportunity is not negative evidence.";
    } else if (effort < 35) {
      outlookTitle = "Reciprocity deserves attention";
      outlook = "The clearest gap is mutual effort. Try not to carry the connection alone; leave space for the other person to initiate, make time or follow through.";
    } else if (effort >= 75 && inPerson >= 65 && chemistry >= 60) {
      outlookTitle = "Mutual connection pattern";
      outlook = "The answers meet the free assessment's criteria for a mutual-connection pattern: frequent reported effort, in-person engagement and conversation chemistry. This is encouraging evidence of engagement, not proof of romantic intent.";
    } else if (inPerson >= 70 && chemistry >= 55) {
      outlookTitle = "Face-to-face connection pattern";
      outlook = "The answers meet the free assessment's criteria for a face-to-face connection pattern. Conversation and in-person engagement stand out; that can also happen in friendship, so clear communication matters.";
    } else if (categories[0].answered >= 4 && online >= 70 && inPerson < 40) {
      outlookTitle = "Digital attention pattern";
      outlook = "The answers meet the free assessment's criteria for a digital-attention pattern. Online activity may be an opening for interaction, but it is not a substitute for direct connection or reciprocal effort.";
    } else if (overall >= 45) {
      outlookTitle = "Cautious connection pattern";
      outlook = "The overall reported-behaviour indicator meets the free assessment's cautious-connection threshold. Some signs are present, but the pattern does not meet the more specific profile criteria.";
    }

    const nextSteps = [];
    if (!adequate) nextSteps.push("Treat unanswered areas as unknown. Do not fill gaps with assumptions or count lack of opportunity as rejection.");
    if (effort !== null && effort < 45) nextSteps.push("Pause before increasing your effort. Give them a natural chance to initiate or help make a plan.");
    if (inPerson !== null && inPerson >= 50) nextSteps.push("Build on a comfortable in-person moment with a natural conversation or simple invitation.");
    if (messaging !== null && messaging >= 50) nextSteps.push("Match their conversational energy. You do not need to keep every chat alive yourself.");
    if (online !== null && online >= 60 && (inPerson === null || inPerson < 50)) nextSteps.push("Look for direct interaction beyond likes, views and reactions before treating online attention as meaningful.");
    if (!nextSteps.length) nextSteps.push("Choose one small, respectful step that feels authentic, then notice whether effort is returned.");

    let invitation = "If it feels appropriate, try something simple and specific: “I’ve enjoyed talking with you. Would you like to grab a coffee sometime?”";
    if (effort !== null && effort < 40)
      invitation = "If you decide to reach out, make one clear invitation rather than repeatedly hinting: “Would you like to do something together this week?” Then let them answer freely and watch whether they help make it happen.";
    else if (chemistry !== null && chemistry >= 60 && inPerson !== null && inPerson >= 60)
      invitation = "You could build on the existing connection: “I always enjoy our conversations. Want to hang out sometime, just us?” Keep it easy to accept or decline.";
    else if (messaging !== null && messaging >= 60 && inPerson !== null && inPerson < 50)
      invitation = "If most of your connection is online, try moving gently into real life: “We should continue this conversation over coffee sometime.”";

    const clarifyingFocus = !adequate
      ? "The most useful next step is to fill in genuine gaps naturally over time. Do not manufacture tests or monitor the other person; simply notice what happens during ordinary interactions."
      : weakestCategory
        ? ({
            "Messaging & Snapchat": "For a clearer read, stop feeling responsible for restarting every chat. Leave a natural pause and notice whether they sometimes initiate or follow up themselves.",
            "Conversation chemistry": "For a clearer read, have a relaxed conversation about something you both enjoy. Notice whether curiosity, questions and personal sharing go both ways.",
            "In-person behaviour": "For a clearer read, create one ordinary, low-pressure chance to talk in person. Notice whether they also seek out the interaction over time.",
            "Effort & mutual interest": "For a clearer read, make one clear, reasonable invitation if you genuinely want to. Then give them space to respond and help make it happen."
          }[weakestCategory.name] || weakestCategory.focus)
        : "There is no single core category that clearly needs attention. Keep noticing whether communication and effort remain mutual across settings.";
    const avoidOverreading = online !== null && online >= 65 && (inPerson === null || inPerson < 50 || effort === null || effort < 50)
      ? "Your online activity answers are relatively high, but that alone is not strong evidence of romantic interest. Likes, story views, streaks and quick reactions can be friendly, habitual or casual. Give more weight to direct conversation, real-life connection and follow-through."
      : "Avoid giving one unusually warm message, a quick reply, eye contact or a social-media reaction too much weight. The more useful evidence is a repeated pattern of voluntary effort across different situations.";
 
    // Distinguish observable engagement from reciprocal initiative without assigning
    // an inner motive such as shyness. The report can describe patterns, not diagnose why.
    let socialStyleReading = {
      title: "The reason behind the pattern is not knowable from answers alone",
      detail: "The answers do not provide a reliable way to tell whether someone is shy, uncertain, busy, friendly or uninterested. Those explanations can look similar from the outside.",
      whatWouldClarify: "Look for whether they sometimes choose to engage, contribute in their own way and follow through when a genuine opportunity is available."
    };
    if (adequate && messaging !== null && chemistry !== null && inPerson !== null && effort !== null) {
      const engagedWhenTogether = chemistry >= 55 && inPerson >= 50;
      const lowInitiative = messaging < 50 || effort < 50;
      const lowAcrossContexts = chemistry < 35 && inPerson < 35 && effort < 35;
      if (engagedWhenTogether && lowInitiative) {
        socialStyleReading = {
          title: "Engagement is clearer than initiative",
          detail: "Your answers suggest that interaction can feel comfortable or engaging once it happens, while spontaneous contact or practical follow-through is less consistent. A reserved communication style or uncertainty could contribute, but the same pattern can also occur when someone enjoys the interaction without wanting to take it further. The answers cannot distinguish those explanations or establish shyness.",
          whatWouldClarify: "Notice whether they sometimes take a small step in their own way: starting a conversation, asking something personal, suggesting another time or following through. You can also make one clear, low-pressure invitation and then leave room for their response."
        };
      } else if (lowAcrossContexts) {
        socialStyleReading = {
          title: "There is limited reported reciprocity across settings",
          detail: "The answers show relatively few signs of engagement in conversation, in-person interaction and practical effort. That is a meaningful description of what you have observed, but it does not reveal the reason. Shyness, limited opportunity, circumstances and lack of interest cannot be separated reliably by this questionnaire.",
          whatWouldClarify: "If there has been little genuine opportunity, allow a natural chance for interaction before concluding anything. If you have already made a clear, respectful effort and it is not returned, take the pattern seriously and step back rather than trying harder to decode it."
        };
      } else if (engagedWhenTogether && effort >= 60) {
        socialStyleReading = {
          title: "Engagement and practical effort both appear",
          detail: "The answers suggest more than passive friendliness: interaction appears engaging and there are reported signs of effort. That is encouraging evidence of willingness to connect, although it still cannot tell you whether the motive is romantic or whether someone is naturally reserved.",
          whatWouldClarify: "Keep getting to know each other and look for consistency. A direct, low-pressure conversation is more reliable than trying to infer a personality or intention from signals."
        };
      }
    }

    const interpretationRules = [
      "Category scores are 0–100 frequency indices based on how often you reported the listed behaviours; they are not the likelihood that someone likes you.",
      "Descriptive bands use a 0–100 frequency index, calculated by scaling the average answer (0–3) to 0–100: 65–100 = behaviours reported more frequently; 35–64 = mixed pattern; 0–34 = behaviours reported less frequently. These are product guideposts, not scientifically validated cut-offs or literal percentages of occasions.",
      "Each category needs at least 3 of its 6 questions answered before its category score is displayed.",
      "The overall indicator is a weighted average: social media ×0.5, messaging ×1.0, conversation chemistry ×1.25, in-person behaviour ×1.5, and effort & mutual interest ×2.0.",
      "The overall indicator is shown only with at least 20 scored answers and at least 3 answers in each of the four core categories: messaging, chemistry, in-person and effort.",
      "Not-sure and skipped answers are excluded. Missing opportunity is unknown, not negative evidence.",
      "A low score is only meaningful when there were genuine opportunities for the behaviour to happen.",
      "One memorable message, reaction or awkward moment should not outweigh a repeated pattern.",
      "Friendliness, personality, culture, shyness and circumstances can explain behaviour that looks like a signal."
    ];

    // Keep the encouraging highlights separate from the caution list in the UI.
    // This avoids showing the same low-frequency answer twice in two report sections.
    const answerInsights = topEncouraging.slice(0, 3).map(x => ({ type: "encouraging", ...x }));

    // Turn selected answers into a concise, answer-led narrative rather than
    // presenting disconnected score cards. Keep every conclusion tied to evidence.
    const narrativeEvidence = answerInsights[0] || null;
    const narrativeGap = keyGaps.find(x => x.category !== (narrativeEvidence && narrativeEvidence.category)) || keyGaps[0] || null;
    let storyTitle = adequate ? "A connection with a pattern worth understanding" : "Your picture is still incomplete";
    let storyOpening = adequate
      ? "Your answers give a useful snapshot of the behaviours you have noticed, but they cannot tell us what the other person feels."
      : "There are some observations here, but not enough coverage to responsibly summarize the overall pattern. Unknown areas should stay unknown.";
    let storyInterpretation = "The most useful way to read this is to look at repeated actions across settings, not to treat any one answer as a verdict.";
    if (!adequate) {
      storyTitle = "Your picture is still incomplete";
      storyOpening = "There are some observations here, but not enough coverage to responsibly summarize the overall pattern. Unknown areas should stay unknown.";
    } else if (effort !== null && effort < 35) {
      storyTitle = "The main question is whether effort is mutual";
      storyOpening = "Your answers describe some moments of connection, but the clearest concern is whether both people are helping the connection move forward.";
      storyInterpretation = "Warm conversations or occasional attention can feel meaningful. They become more informative when the other person also initiates, makes time and follows through.";
    } else if (warmthWithoutConsistency) {
      storyTitle = "There is warmth, but consistency is the question";
      storyOpening = "Your answers describe care or consideration alongside less frequent planning or follow-through. Those can coexist without giving a simple yes-or-no answer about someone's intentions.";
      storyInterpretation = "Warmth matters, but plans becoming real and effort being shared are more useful ways to understand whether a connection is moving forward. Circumstances and communication styles still matter.";
    } else if (conversationWithoutInitiation) {
      storyTitle = "They engage with you, but may not often make the first move";
      storyOpening = "Your answers suggest that conversations can be engaging once they get going, while spontaneous initiation is less common.";
      storyInterpretation = "Some people are naturally quieter or hesitant about starting chats. Rather than testing them, leave a little room for them to initiate sometimes and notice the pattern over time.";
    } else if (effort >= 75 && inPerson >= 65 && chemistry >= 60) {
      storyTitle = "Several kinds of connection are showing up";
      storyOpening = "Your answers point to engagement in conversation, in-person interaction and mutual effort—not just passive online attention.";
      storyInterpretation = "That combination is encouraging because the pattern appears in more than one setting. It still could describe a close friendship, so the person's intentions are best clarified through communication.";
    } else if (online !== null && online >= 65 && (inPerson === null || inPerson < 50 || effort === null || effort < 50)) {
      storyTitle = "Online attention is not yet matched by clear real-world evidence";
      storyOpening = "You notice online engagement, while the answers show less consistent evidence in person or through follow-through.";
      storyInterpretation = "This does not mean the online attention is meaningless. It means it is too early to treat likes, views or reactions as a strong conclusion without more direct, mutual interaction.";
    } else if (inPerson >= 60 && online !== null && online < 40) {
      storyTitle = "The stronger signs appear away from social media";
      storyOpening = "Your answers suggest that face-to-face interaction is more noticeable than online activity.";
      storyInterpretation = "That is a useful reminder that people have different online habits. Repeated in-person warmth and voluntary time together deserve more attention than social-media frequency.";
    } else if (chemistry >= 60 && effort !== null && effort < 50) {
      storyTitle = "The conversations may flow better than the follow-through";
      storyOpening = "You describe enjoyable conversation, but the practical signs of shared initiative are less consistent.";
      storyInterpretation = "Chemistry can be genuine without meaning someone is ready to pursue something closer. Watch whether good conversations are matched by actions over time.";
    }
    const storyEvidence = narrativeEvidence
      ? "One of your clearest reported positives is " + narrativeEvidence.question.toLowerCase() + " (" + narrativeEvidence.answer.toLowerCase() + "). " + narrativeEvidence.evidenceContext
      : "There is not yet enough answered evidence to identify a standout positive behaviour.";
    const storyCaution = narrativeGap
      ? "A point to keep in perspective: " + narrativeGap.question + " — " + narrativeGap.answer.toLowerCase() + ". " + narrativeGap.alternativeExplanation
      : "No clear caution stood out in the answers provided; that does not remove the uncertainty inherent in interpreting another person's behaviour.";
    const story = { title: storyTitle, opening: storyOpening, interpretation: storyInterpretation, evidence: storyEvidence, caution: storyCaution };

    return {
      adequate, answered, overall: adequate ? overall : null, coreCoverage,
      outlookTitle, outlook, categories, strongestCategory, weakestCategory,
      topEncouraging, keyGaps, answerInsights, story, patterns, nextSteps, invitation, clarifyingFocus, avoidOverreading, crossContextTitle, crossContextDetail, socialStyleReading, interpretationRules,
      responseGuide: [
        { situation: "They say yes and help make a plan", meaning: "That is a positive sign of willingness to spend time together. Enjoy it without treating one plan as proof of romantic intent.", response: "Agree on a simple detail and let the time together unfold naturally." },
        { situation: "They cannot make it, but suggest another time", meaning: "A genuine alternative shows initiative and helps keep the possibility open. The follow-through will matter more than the wording alone.", response: "Be flexible if you want to, and see whether the alternative becomes a real plan." },
        { situation: "They respond warmly but stay vague", meaning: "Warmth can be sincere, but a vague response does not establish a plan. They may be unsure, busy or simply not interested in meeting one-on-one.", response: "You can leave the door open once, then let them take the next step. Avoid repeatedly asking for clarity through hints." },
        { situation: "They decline, do not reply, or do not follow through", meaning: "Treat the answer or lack of follow-through as a boundary or lack of availability, whatever the reason may be.", response: "Respect it, do not keep pressing, and put your energy into connections where effort is returned." }
      ],
      disclaimer: "This report organizes your self-reported observations. It cannot read minds, establish romantic intent or calculate the probability that someone likes you. It is a reflection tool, not a validated psychological test."
    };
  }

  root.CrushPremium = Object.freeze({ buildPremiumReport });
})(typeof window !== "undefined" ? window : this);
