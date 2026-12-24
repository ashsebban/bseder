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
- **End with a question that has several good answers.** Smart people at the same table should be
  able to disagree, and each side should have something in the dvar Torah to stand on. Before using
  one, write down at least two answers you'd respect. If you can only find one, try another question.
  - Make it about something everyone has seen, so nobody needs to know the parsha to join in.
  - Don't hint at the answer on the page. People stop arguing once they see one.
  - Not a worksheet ("where could you do that this week?") and not an instruction.
  - Example, Vayechi: "Someone gives a huge donation and gets their name on the building. Is it
    chesed? And does it matter if the name was part of the deal from the start?" One side: Rashi's
    word is "expects", so motivation decides. The other: Yosef was fine because nothing was promised.
- **Keep our words apart from theirs.** The lesson and question are ours, and the page says so.
- **Licenses:** use sources Sefaria marks public domain, CC0 or CC-BY (credit them). Modern
  dvrei Torah need the author's permission; otherwise link.
- **Have someone who learns check it,** then set `checkedBy`. Until then the page says it is a draft.
