// What the parsha page shows. How to write one: docs/PARSHA.md.

export interface Source {
  /** Who says it and where, e.g. "Rashi, Bereishis 47:29". */
  from: string;
  /** The exact words, copied from the link. Never retyped from memory or shortened inside. */
  hebrew: string;
  /** Our plain-English translation. */
  means: string;
  url: string;
}
export interface Parsha {
  slug: string;
  /** The name the Jewish calendar library uses. */
  calendarName: string;
  name: string;
  where: string;
  steps: { text: string; where: string }[];
  dvarTorah: { title: string; opening: Source; question: string; questionSource?: Source; answer: Source; lesson: string; askTheTable: string };
  /** Who checked it, once someone who learns has. Until then the page says it is a draft. */
  checkedBy?: string;
}

const sefaria = (ref: string) => `https://www.sefaria.org/${ref}`;

export const PARSHIYOS: Parsha[] = [
  {
    slug: "vayechi", calendarName: "Vayechi", name: "Vayechi", where: "Bereishis 47:28–50:26",
    steps: [
      { text: "Yaakov lives his last 17 years in Egypt. Near the end he has Yosef swear to bury him in Eretz Yisrael, not in Egypt.", where: "47:28–31" },
      { text: "Yaakov is ill, and Yosef brings his sons Menashe and Efraim. Yaakov says the two will count as his own sons, like Reuven and Shimon.", where: "48:1–7" },
      { text: "Yaakov crosses his hands and puts his right hand on Efraim, the younger one. Yosef tries to correct him. Yaakov says he knows exactly what he is doing.", where: "48:8–20" },
      { text: "He gathers all his sons and gives each one his own words. Reuven loses first place, Shimon and Levi are rebuked for their anger, and Yehuda is given kingship.", where: "49:1–28" },
      { text: "Yaakov dies. Egypt mourns him, and a huge procession brings him to Me’aras HaMachpeilah in Chevron.", where: "49:29–50:14" },
      { text: "The brothers are afraid Yosef will now take revenge. He tells them that they meant him harm, but Hashem meant it for good, and he promises to look after them.", where: "50:15–21" },
      { text: "Yosef dies at 110, after making them swear to take his bones along when Hashem brings them out of Egypt.", where: "50:22–26" },
    ],
    dvarTorah: {
      title: "Saying yes before you know what you’ll get",
      opening: {
        from: "Rashi, Bereishis 47:29", url: sefaria("Rashi_on_Genesis.47.29"),
        hebrew: "חֶסֶד שֶׁעוֹשִׂין עִם הַמֵּתִים הוּא חֶסֶד שֶׁל אֱמֶת, שֶׁאֵינוֹ מְצַפֶּה לְתַשְׁלוּם גְּמוּל",
        means: "Kindness done for the dead is true kindness, because the person doing it doesn’t expect to be paid back.",
      },
      question: "But Yosef was paid back! Later on Yaakov gives him the city of Shechem, and Rashi says why:",
      questionSource: {
        from: "Rashi, Bereishis 48:22", url: sefaria("Rashi_on_Genesis.48.22"),
        hebrew: "לְפִי שֶׁאַתָּה טוֹרֵחַ לְהִתְעַסֵּק בִּקְבוּרָתִי",
        means: "Because you are going to the trouble of burying me.",
      },
      answer: {
        from: "Sifsei Chachamim, Bereishis 47:29", url: sefaria("Siftei_Chakhamim,_Genesis.47.29"),
        hebrew: "בשעה שביקש יעקב מיוסף שיקבר אותו בארץ ישראל לא הבטיחו ליתן לו כלום וגם לא היה בדעתו ליתן לו שכם",
        means: "At the time Yaakov asked Yosef to bury him in Eretz Yisrael, he didn’t promise him anything, and he didn’t yet have in mind to give him Shechem.",
      },
      lesson: "It all depends on when. Yosef said yes while there was nothing on the table, so a gift that came later couldn’t turn his yes into a deal. We usually can’t control whether we’ll be thanked. What we can control is the moment we agree. If “what will I get?” isn’t part of that moment, then a thank-you afterward takes nothing away from the chesed, and we don’t have to push it away.",
      askTheTable: "When did you last say yes to someone before working out what it would cost you or get you? If you had stopped to count, would you still have said yes?",
    },
  },
  {
    slug: "shemos", calendarName: "Shemot", name: "Shemos", where: "Shemos 1:1–6:1",
    steps: [
      { text: "Yaakov’s family grows into a nation. A new king is afraid of them and makes them slaves.", where: "1:1–14" },
      { text: "Pharaoh orders the midwives, Shifra and Puah, to kill the baby boys. They refuse. He then orders every boy thrown into the Nile.", where: "1:15–22" },
      { text: "Moshe’s mother hides him for three months, then sets him by the river in a basket. Pharaoh’s daughter finds him, and his own mother is hired to nurse him.", where: "2:1–10" },
      { text: "Grown up, Moshe goes out to his brothers and kills an Egyptian who is beating one of them. He runs to Midian and marries Tzipporah.", where: "2:11–25" },
      { text: "Hashem calls to Moshe from the burning bush and sends him to Pharaoh. Moshe keeps objecting. Hashem says his brother Aharon will speak for him.", where: "3:1–4:17" },
      { text: "Moshe goes back to Egypt and Aharon comes out to meet him. They speak to the people, and the people believe.", where: "4:18–31" },
      { text: "Pharaoh refuses and makes the work harder: the same number of bricks, but no straw. Moshe asks Hashem why, and Hashem answers, “Now you will see.”", where: "5:1–6:1" },
    ],
    dvarTorah: {
      title: "Happy on the inside",
      opening: {
        from: "Rashi, Shemos 4:10", url: sefaria("Rashi_on_Exodus.4.10"),
        hebrew: "וְכָל זֶה שֶׁלֹּא הָיָה רוֹצֶה לִטֹּל גְּדֻלָּה עַל אַהֲרֹן אָחִיו שֶׁהָיָה גָּדוֹל הֵימֶנּוּ",
        means: "Moshe held back all this time because he didn’t want to take a position above his brother Aharon, who was older than he was.",
      },
      question: "Hashem answers that Aharon “will see you and be happy in his heart” (4:14). Why “in his heart”? Wouldn’t it be enough to say he’ll be happy?",
      answer: {
        from: "Rashi, Shemos 4:14", url: sefaria("Rashi_on_Exodus.4.14"),
        hebrew: "לֹא כְשֶׁאַתָּה סָבוּר, שֶׁיְּהֵא מַקְפִּיד עָלֶיךָ שֶׁאַתָּה עוֹלֶה לִגְדֻלָּה; וּמִשָּׁם זָכָה אַהֲרֹן לַעֲדִי הַחֹשֶׁן הַנָּתוּן עַל הַלֵּב",
        means: "It isn’t as you think, that he’ll resent you for rising to greatness. And from this Aharon earned the choshen, the breastplate, which is worn on the heart.",
      },
      lesson: "Moshe wasn’t worried about what Aharon would say. He was worried about what Aharon would feel and never say. So a smile wouldn’t have answered him; only the heart would. And look where the reward went. The choshen sits on the exact spot where the jealousy could have been. No one but Hashem could have known what was in there, and that is the part He rewarded.",
      askTheTable: "Think of someone whose good news was hard for you to hear. You probably said the right words. What would help your heart catch up with them?",
    },
  },
  {
    slug: "vaera", calendarName: "Vaera", name: "Va’era", where: "Shemos 6:2–9:35",
    steps: [
      { text: "Hashem promises to take the people out, save them, redeem them and make them His. They are too crushed by the work to listen.", where: "6:2–9" },
      { text: "Moshe says Pharaoh won’t listen to him because he struggles to speak. The Torah stops to give the family line of Moshe and Aharon.", where: "6:10–30" },
      { text: "Aharon’s staff turns into a serpent in front of Pharaoh. The magicians do the same, but his staff swallows theirs.", where: "7:1–13" },
      { text: "Blood, then frogs. Pharaoh begs for the frogs to go, and as soon as they do he changes his mind.", where: "7:14–8:11" },
      { text: "Lice, which the magicians can’t copy: “It is the finger of G-d.” Then wild animals, which stay out of Goshen, where Bnei Yisrael live.", where: "8:12–28" },
      { text: "A plague on the animals, then boils.", where: "9:1–12" },
      { text: "Hail with fire inside it. Pharaoh admits he was wrong, and once it stops he refuses again.", where: "9:13–35" },
    ],
    dvarTorah: {
      title: "Not by my hand",
      opening: {
        from: "Rashi, Shemos 7:19", url: sefaria("Rashi_on_Exodus.7.19"),
        hebrew: "לְפִי שֶׁהֵגֵן הַיְאוֹר עַל מֹשֶׁה כְּשֶׁנִּשְׁלַךְ לְתוֹכוֹ, לְפִיכָךְ לֹא לָקָה עַל יָדוֹ לֹא בַדָּם וְלֹא בַצְפַרְדְּעִים, וְלָקָה עַל יְדֵי אַהֲרֹן",
        means: "The river protected Moshe when he was put into it as a baby. So it wasn’t struck by him, not for blood and not for frogs. It was struck by Aharon.",
      },
      question: "The river did something for Moshe once, about eighty years earlier. If he still owed it thanks, why was it struck at all? And if it had to be struck, what did it matter who did it?",
      answer: {
        from: "Rashi, Shemos 8:12, on the dust that became lice", url: sefaria("Rashi_on_Exodus.8.12"),
        hebrew: "לֹא הָיָה הֶעָפָר כְּדַאי לִלְקוֹת עַ\"יְ מֹשֶׁה, לְפִי שֶׁהֵגֵן עָלָיו כְּשֶׁהָרַג אֶת הַמִּצְרִי וַיִּטְמְנֵהוּ בַּחוֹל, וְלָקָה עַל יְדֵי אַהֲרֹן",
        means: "It wasn’t right for the dust to be struck by Moshe, because it protected him when he killed the Egyptian and hid him in the sand. So it was struck by Aharon.",
      },
      lesson: "Rashi doesn’t say the river or the dust shouldn’t be struck. He says, both times, not by Moshe. The plagues went ahead on schedule, and only the hand changed. So owing someone thanks doesn’t mean pretending they’re always right, or stopping something that has to happen. It means there are things that may need to be done or said to them, and you shouldn’t be the one to do it.",
      askTheTable: "Is there someone who once helped you and whom you now find difficult? What would you still do or say to them, and what should you leave for someone else?",
    },
  },
  {
    slug: "bo", calendarName: "Bo", name: "Bo", where: "Shemos 10:1–13:16",
    steps: [
      { text: "Locusts eat whatever the hail left. Pharaoh asks for forgiveness, then refuses again.", where: "10:1–20" },
      { text: "Three days of darkness so thick that no Egyptian can move. Bnei Yisrael have light in their homes.", where: "10:21–29" },
      { text: "Moshe warns Pharaoh about the last plague: at about midnight, every firstborn in Egypt will die.", where: "11:1–10" },
      { text: "Bnei Yisrael get their first mitzvah as a nation, the new month. Then the laws of the korban Pesach and matzah.", where: "12:1–20" },
      { text: "They put blood on their doorposts and stay inside. At midnight the firstborn of Egypt die, and Pharaoh sends them out that night.", where: "12:21–36" },
      { text: "They leave in such a hurry that their dough has no time to rise.", where: "12:37–51" },
      { text: "Mitzvos to remember it by: the firstborn, telling your child, and a sign on the arm and between the eyes, which is tefillin.", where: "13:1–16" },
    ],
    dvarTorah: {
      title: "All you have to do is wait",
      opening: {
        from: "Rashi, Shemos 12:17, quoting Rabbi Yoshiyah", url: sefaria("Rashi_on_Exodus.12.17"),
        hebrew: "אַל תְּהִי קוֹרֵא אֶת הַמַּצּוֹת, אֶלָּא אֶת הַמִּצְווֹת",
        means: "The pasuk says “guard the matzos.” Don’t read it as matzos; read it as mitzvos. (In the Torah the two words are spelled the same.)",
      },
      question: "Why compare a mitzvah to dough? If the point is only “don’t miss your chance,” there are simpler comparisons.",
      answer: {
        from: "Rashi, Shemos 12:17", url: sefaria("Rashi_on_Exodus.12.17"),
        hebrew: "כְּדֶרֶךְ שֶׁאֵין מַחֲמִיצִין אֶת הַמַּצָּה, כָּךְ אֵין מַחֲמִיצִין אֶת הַמִּצְוָה, אֶלָּא אִם בָּאָה לְיָדְךָ, עֲשֵׂה אוֹתָהּ מִיָּד",
        means: "Just as we don’t let matzah become chametz, we don’t let a mitzvah become chametz. If it comes to your hand, do it right away.",
      },
      lesson: "Matzah and chametz start as the same flour and water. To ruin matzah you don’t have to add anything or decide anything. You just leave it there. That’s how mitzvos are usually lost too: we don’t say no, we say “in a minute.” And Rashi gives a limit. He says “if it comes to your hand.” He isn’t asking us to chase every mitzvah in the world, only not to let the one we’re already holding sit.",
      askTheTable: "What good thing is already in your hands, one you’ve agreed to or even started, that is quietly sitting there? What would it take to do it right after Shabbos?",
    },
  },
  {
    slug: "beshalach", calendarName: "Beshalach", name: "Beshalach", where: "Shemos 13:17–17:16",
    steps: [
      { text: "Hashem leads the people the long way around. Moshe takes Yosef’s bones, as the brothers swore in Vayechi. A cloud leads them by day and fire by night.", where: "13:17–22" },
      { text: "Pharaoh changes his mind and chases them. They are trapped between his army and the sea.", where: "14:1–14" },
      { text: "The sea splits. Bnei Yisrael walk through on dry land, and the water comes back over the Egyptians.", where: "14:15–31" },
      { text: "Moshe and the people sing the Shirah, and Miriam leads the women with drums.", where: "15:1–21" },
      { text: "The water at Marah is bitter and is made sweet. When they run out of food, the mon starts to fall, with a double portion on Friday for Shabbos.", where: "15:22–16:36" },
      { text: "They are thirsty again, and Moshe hits the rock to bring out water.", where: "17:1–7" },
      { text: "Amalek attacks. Yehoshua leads the fight while Moshe stands on the hill with his hands raised, and Aharon and Chur hold them up.", where: "17:8–16" },
    ],
    dvarTorah: {
      title: "No cushion",
      opening: {
        from: "Rashi, Shemos 17:12", url: sefaria("Rashi_on_Exodus.17.12"),
        hebrew: "בִּשְׁבִיל שֶׁנִּתְעַצֵּל בַּמִּצְוָה וּמִנָּה אַחֵר תַּחְתָּיו, נִתְיַקְּרוּ יָדָיו",
        means: "Moshe’s hands grew heavy because he was slow about the mitzvah of fighting Amalek and appointed someone else in his place.",
      },
      question: "His hands are so heavy that two people have to hold them up, yet the pasuk says they sat him on a stone. The Gemara asks what we would ask:",
      questionSource: {
        from: "Gemara, Taanis 11a", url: sefaria("Taanit.11a"),
        hebrew: "וְכִי לֹא הָיָה לוֹ לְמֹשֶׁה כַּר אֶחָד אוֹ כֶּסֶת אַחַת לֵישֵׁב עָלֶיהָ?",
        means: "Didn’t Moshe have a single pillow or cushion to sit on?",
      },
      answer: {
        from: "Rashi, on the same pasuk", url: sefaria("Rashi_on_Exodus.17.12"),
        hebrew: "וְלֹא יָשַׁב לוֹ עַל כַּר וָכֶסֶת. אָמַר: יִשְׂרָאֵל שְׁרוּיִין בְּצַעַר, אַף אֲנִי אֶהְיֶה עִמָּהֶם בְּצַעַר",
        means: "He didn’t sit on a cushion or a pillow. He said: Yisrael is in distress, so I too will be with them in distress.",
      },
      lesson: "Put the two Rashis together. Moshe had already sent Yehoshua to do the hard part, and in the middle of a battle he couldn’t take that back. But he could decide how he would sit. The stone didn’t win the war. It meant that the person who had handed over the job hadn’t handed over the worry. Sometimes someone else really is the one doing it: the nurse, the lawyer, the sister who lives closer. We can still choose not to get comfortable while they do.",
      askTheTable: "What have you handed to someone else lately? How would they know that you’re still in it with them?",
    },
  },
];

export function parshaForCalendar(calendarName: string | undefined): Parsha | undefined {
  return PARSHIYOS.find(p => p.calendarName === calendarName);
}
