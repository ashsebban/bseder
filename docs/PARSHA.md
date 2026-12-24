# Writing the weekly parsha page

Content lives in `src/features/shabbos/content/parshiyos.ts`. The Shabbos tab links to a parsha
only if it is there, so a missing week just doesn't show.

## The shape

1. **What happened:** 5–7 short steps with the pesukim. Only what the pesukim say.
2. **Dvar Torah:** told the way you would say it at the table, in about two minutes. Set the scene
   (who, where, what is going on), lead into each quote, then explain it. Then the question, the
   answer, the lesson, and a question for the table.

## Rules

- **Quote the real words.** Copy the Hebrew from the source (Sefaria) and link to it. Never quote
  from memory or from someone's summary. Read the whole comment: a summary of the Sifsei Chachamim
  on Vayechi nearly gave us a lesson he doesn't support.
- **Never drop a quote in cold.** Assume the listener hasn't learned the parsha. Before a quote, say
  what is happening and what it answers. After it, say what it adds. A test checks both are there.
- **Say what it means** in plain English, and explain who a commentator is if he is less known.
- **The question comes from the source** or a real difficulty in it, not a setup.
- **The lesson comes from the detail in the answer.** Test: could it be said about a different
  dvar Torah? If so, it is too general. Rewrite it.
- **The lesson has to be worth walking away with.** Say it in one line. If the answer is "of course",
  keep digging. Vayechi first landed on "being thanked is fine". It got good when it
  reached chesed inside a paid job.
- **One point, all the way through.** If the bigger point needs a second set of sources, look for an
  example that fits the first set better. Vayechi had a Gemara about scribes added on; a nurse giving
  extra care made the same point straight from Yosef.
- **End with a question** someone can answer about their own week. Don't end with an instruction.
  It should get a story, a laugh, a confession or an argument out of anyone at the table, whether or
  not they learn. If it sounds like a worksheet ("where could you do that this week?"), try again.
- **Keep our words apart from theirs.** The lesson and question are ours, and the page says so.
- **Licenses:** use sources Sefaria marks public domain, CC0 or CC-BY (credit them). Modern
  dvrei Torah need the author's permission; otherwise link.
- **Have someone who learns check it,** then set `checkedBy`. Until then the page says it is a draft.
