# Writing the weekly parsha page

Content lives in `src/features/shabbos/content/parshiyos.ts`. The Shabbos tab links to a parsha
only if it is there, so a missing week just doesn't show.

## The shape

1. **What happened:** 5–7 short steps with the pesukim. Only what the pesukim say.
2. **Dvar Torah:** source, question, answer, lesson, question for the table. About two minutes to say.

## Rules

- **Quote the real words.** Copy the Hebrew from the source (Sefaria) and link to it. Never quote
  from memory or from someone's summary. Read the whole comment: a summary of the Sifsei Chachamim
  on Vayechi nearly gave us a lesson he doesn't support.
- **Then say what it means,** in plain English.
- **The question comes from the source** or a real difficulty in it, not a setup.
- **The lesson comes from the detail in the answer.** Test: could it be said about a different
  dvar Torah? If so, it is too general. Rewrite it.
- **End with a question** someone can answer about their own week. Don't end with an instruction.
- **Keep our words apart from theirs.** The lesson and question are ours, and the page says so.
- **Licenses:** use sources Sefaria marks public domain, CC0 or CC-BY (credit them). Modern
  dvrei Torah need the author's permission; otherwise link.
- **Have someone who learns check it,** then set `checkedBy`. Until then the page says it is a draft.
