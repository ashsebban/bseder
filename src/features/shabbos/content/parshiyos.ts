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
  dvarTorah: {
    title: string;
    /** Read top to bottom, the way you would say it: our words, with each quote led into and explained. */
    told: (string | Source)[];
    lesson: string;
    askTheTable: string;
  };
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
      title: "Getting paid and still meaning it",
      told: [
        "Yaakov is at the end of his life. He calls in his son Yosef, the most powerful man in Egypt after Pharaoh, and asks him for one thing: don’t bury me here. Take me home and bury me with my fathers in Eretz Yisrael. But he asks in an unusual way. He calls it “chesed ve’emes,” kindness and truth (47:29).",
        "What does truth have to do with kindness? Rashi says Yaakov is talking about one special kind:",
        { from: "Rashi, Bereishis 47:29", url: sefaria("Rashi_on_Genesis.47.29"),
          hebrew: "חֶסֶד שֶׁעוֹשִׂין עִם הַמֵּתִים הוּא חֶסֶד שֶׁל אֱמֶת, שֶׁאֵינוֹ מְצַפֶּה לְתַשְׁלוּם גְּמוּל",
          means: "Kindness done for the dead is true kindness, because the person doing it doesn’t expect to be paid back." },
        "When you help a friend, a small part of you knows that one day he might help you. When you bury someone, that can’t happen. So you know the kindness is real.",
        "But there’s a problem. In the next chapter Yaakov gives Yosef a gift, the city of Shechem. And look at the reason Rashi gives for it:",
        { from: "Rashi, Bereishis 48:22", url: sefaria("Rashi_on_Genesis.48.22"),
          hebrew: "לְפִי שֶׁאַתָּה טוֹרֵחַ לְהִתְעַסֵּק בִּקְבוּרָתִי",
          means: "Because you are going to the trouble of burying me." },
        "So Yosef was paid back after all, and for this very favor! How can Rashi call it the kindness that expects nothing in return?",
        "The Sifsei Chachamim, a commentary that explains Rashi, says to look at when each thing happened:",
        { from: "Sifsei Chachamim, Bereishis 47:29", url: sefaria("Siftei_Chakhamim,_Genesis.47.29"),
          hebrew: "בשעה שביקש יעקב מיוסף שיקבר אותו בארץ ישראל לא הבטיחו ליתן לו כלום וגם לא היה בדעתו ליתן לו שכם",
          means: "At the time Yaakov asked Yosef to bury him in Eretz Yisrael, he didn’t promise him anything, and he didn’t yet have in mind to give him Shechem." },
        "First Yosef said yes. Only later did Yaakov decide to give him something. When Yosef agreed, there was nothing on the table, so the gift didn’t make his kindness any less true.",
        "That works for Yosef. But most of us work for a living, and we know the pay before we start. Can a job still be a mitzvah? The Gemara talks about people in exactly that spot: the ones who write and sell sifrei Torah, tefillin and mezuzos for a living.",
        { from: "Gemara, Pesachim 50b", url: sefaria("Pesachim.50b.10"),
          hebrew: "אינן רואין סימן ברכה לעולם ואם עוסקין לשמה רואין",
          means: "They never see a sign of blessing from it. But if they do it for its own sake, they do." },
        "Notice what it doesn’t say. It doesn’t say “if they do it for free.” This is their living either way, and they can still be doing it for its own sake. So what does that mean for someone who is at work? Rashi explains:",
        { from: "Rashi, Pesachim 50b", url: sefaria("Rashi_on_Pesachim.50b.10"),
          hebrew: "להיות המצוה מצויה לצריכין לה",
          means: "So that the mitzvah will be there for the people who need it." },
        "Picture two scribes. They write the same tefillin and charge the same price. One is thinking only about the sale. The other also wants someone to have tefillin to put on. The money is the same. The kavana isn’t.",
      ],
      lesson: "We tend to think that once you’re paid, it’s just a job, and only volunteers get to do real chesed. These sources say otherwise. Yosef was given a whole city and it was still true kindness. The scribe goes home with his pay and has still worked for the mitzvah. The money doesn’t decide it. What you had in mind when you said yes does. And Rashi’s kavana is one you can have at work: I’m doing this so it’ll be there for the person who needs it. A nurse, a teacher or an electrician can mean that and still cash the check.",
      askTheTable: "Who is the person who actually needs the work you do? What would feel different on Monday morning if you started with them in mind?",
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
      told: [
        "Hashem speaks to Moshe from the burning bush and tells him to take Bnei Yisrael out of Egypt. You’d expect him to say yes. Instead he keeps finding reasons to say no: who am I to go, they won’t believe me, I’m not good at speaking. Rashi says this went on for a whole week, and that behind all the reasons there was really only one:",
        { from: "Rashi, Shemos 4:10", url: sefaria("Rashi_on_Exodus.4.10"),
          hebrew: "וְכָל זֶה שֶׁלֹּא הָיָה רוֹצֶה לִטֹּל גְּדֻלָּה עַל אַהֲרֹן אָחִיו שֶׁהָיָה גָּדוֹל הֵימֶנּוּ",
          means: "All this was because he didn’t want to take a position above his brother Aharon, who was older than he was." },
        "Aharon was the older brother, and Rashi adds that he was already a prophet. Moshe was afraid that saying yes would hurt him.",
        "Hashem answers that exact worry. He tells Moshe that Aharon is coming out to meet him, “and he will see you and be happy in his heart” (4:14). But why add “in his heart”? If Aharon comes out smiling, isn’t that enough?",
        "Rashi explains what Hashem was telling Moshe, and what Aharon got for it:",
        { from: "Rashi, Shemos 4:14", url: sefaria("Rashi_on_Exodus.4.14"),
          hebrew: "לֹא כְשֶׁאַתָּה סָבוּר, שֶׁיְּהֵא מַקְפִּיד עָלֶיךָ שֶׁאַתָּה עוֹלֶה לִגְדֻלָּה; וּמִשָּׁם זָכָה אַהֲרֹן לַעֲדִי הַחֹשֶׁן הַנָּתוּן עַל הַלֵּב",
          means: "It isn’t as you think, that he’ll resent you for rising to greatness. And from this Aharon earned the choshen, which is worn on the heart." },
        "The choshen was the breastplate that Aharon later wore as Kohen Gadol, set with stones for the twelve shevatim. His heart was happy for his brother, so his heart is where it went.",
      ],
      lesson: "Moshe wasn’t worried about what Aharon would say. He was worried about what Aharon would feel and never say. A smile wouldn’t have answered that; only his heart would. And look where the reward went: on the exact spot where the jealousy could have been. No one but Hashem could know what was in there, and that is the part He rewarded.",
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
      told: [
        "The first plague is about to begin. The river will turn to blood, and someone has to strike it. Moshe is the leader, so you’d think it would be him. But Hashem tells him to have Aharon do it (7:19).",
        "Rashi says the reason goes back to when Moshe was a baby. Pharaoh was drowning the Jewish boys, and Moshe’s mother hid him in a basket at the edge of that same river:",
        { from: "Rashi, Shemos 7:19", url: sefaria("Rashi_on_Exodus.7.19"),
          hebrew: "לְפִי שֶׁהֵגֵן הַיְאוֹר עַל מֹשֶׁה כְּשֶׁנִּשְׁלַךְ לְתוֹכוֹ, לְפִיכָךְ לֹא לָקָה עַל יָדוֹ לֹא בַדָּם וְלֹא בַצְפַרְדְּעִים, וְלָקָה עַל יְדֵי אַהֲרֹן",
          means: "The river protected Moshe when he was put into it. So it wasn’t struck by him, not for blood and not for frogs. It was struck by Aharon." },
        "Then it happens again. The plague of lice starts with striking the dust, and again it’s Aharon who does it. What did Moshe owe the dust? Years earlier he had killed an Egyptian who was beating a Jew, and he hid the body in the sand:",
        { from: "Rashi, Shemos 8:12", url: sefaria("Rashi_on_Exodus.8.12"),
          hebrew: "לֹא הָיָה הֶעָפָר כְּדַאי לִלְקוֹת עַ\"יְ מֹשֶׁה, לְפִי שֶׁהֵגֵן עָלָיו כְּשֶׁהָרַג אֶת הַמִּצְרִי וַיִּטְמְנֵהוּ בַּחוֹל, וְלָקָה עַל יְדֵי אַהֲרֹן",
          means: "It wasn’t right for the dust to be struck by Moshe, because it protected him when he killed the Egyptian and hid him in the sand. So it was struck by Aharon." },
        "But if Moshe really owed them thanks, why were they struck at all? Look at what Rashi says, both times. He never says the river and the dust shouldn’t be struck. He says they shouldn’t be struck by Moshe. The plagues still came. Only the hand changed.",
      ],
      lesson: "Owing someone thanks doesn’t mean pretending they’re always right, or stopping something that has to happen. Moshe didn’t ask Hashem to skip the plague. It means that some things may need to be done or said to a person who once helped you, and you shouldn’t be the one to do it.",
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
      told: [
        "Just before Bnei Yisrael leave Egypt, Hashem gives them the laws of Pesach. One of them is “ushmartem es hamatzos,” guard the matzos (12:17). The simple meaning is to watch the dough, so that it doesn’t rise and become chametz.",
        "Then Rashi brings a second meaning, from Rabbi Yoshiyah. A Torah scroll has no vowels, and without them the word for matzos can also be read as “mitzvos”:",
        { from: "Rashi, Shemos 12:17", url: sefaria("Rashi_on_Exodus.12.17"),
          hebrew: "אַל תְּהִי קוֹרֵא אֶת הַמַּצּוֹת, אֶלָּא אֶת הַמִּצְווֹת",
          means: "Don’t read it as “the matzos.” Read it as “the mitzvos.”" },
        "So now the pasuk is saying: guard the mitzvos. But guard them from what? And what does a mitzvah have to do with dough? Rashi goes on:",
        { from: "Rashi, Shemos 12:17", url: sefaria("Rashi_on_Exodus.12.17"),
          hebrew: "כְּדֶרֶךְ שֶׁאֵין מַחֲמִיצִין אֶת הַמַּצָּה, כָּךְ אֵין מַחֲמִיצִין אֶת הַמִּצְוָה, אֶלָּא אִם בָּאָה לְיָדְךָ, עֲשֵׂה אוֹתָהּ מִיָּד",
          means: "Just as we don’t let matzah become chametz, we don’t let a mitzvah become chametz. If it comes to your hand, do it right away." },
        "Dough becomes chametz when you leave it sitting. A mitzvah can be left sitting too.",
      ],
      lesson: "Matzah and chametz start as the same flour and water. To ruin matzah you don’t have to add anything or decide anything. You just leave it there. That’s how we usually lose mitzvos too: we don’t say no, we say “in a minute.” And notice Rashi’s words, “if it comes to your hand.” He isn’t asking us to chase every mitzvah in the world, only not to let the one we’re already holding sit.",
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
      title: "No pillow",
      told: [
        "Not long after they leave Egypt, Bnei Yisrael are attacked by Amalek. Moshe sends Yehoshua to lead the fight, and he himself goes up a hill with Aharon and Chur. As long as his hands are raised, Bnei Yisrael are winning. When they come down, Amalek is (17:11).",
        "Then his hands get heavy. You’d think he was just tired. Rashi says there was more to it:",
        { from: "Rashi, Shemos 17:12", url: sefaria("Rashi_on_Exodus.17.12"),
          hebrew: "בִּשְׁבִיל שֶׁנִּתְעַצֵּל בַּמִּצְוָה וּמִנָּה אַחֵר תַּחְתָּיו, נִתְיַקְּרוּ יָדָיו",
          means: "Because he was slow about the mitzvah and appointed someone else in his place, his hands grew heavy." },
        "Fighting Amalek was Moshe’s own job, and he had given it to somebody else. That’s what was weighing on his hands.",
        "So Aharon and Chur hold his hands up, and they give him something to sit on. It’s a stone. The Gemara asks what anyone would ask:",
        { from: "Gemara, Taanis 11a", url: sefaria("Taanit.11a"),
          hebrew: "וְכִי לֹא הָיָה לוֹ לְמֹשֶׁה כַּר אֶחָד אוֹ כֶּסֶת אַחַת לֵישֵׁב עָלֶיהָ?",
          means: "Didn’t Moshe have a single pillow or cushion to sit on?" },
        "Of course he could have had one. Rashi brings the answer:",
        { from: "Rashi, Shemos 17:12", url: sefaria("Rashi_on_Exodus.17.12"),
          hebrew: "וְלֹא יָשַׁב לוֹ עַל כַּר וָכֶסֶת. אָמַר: יִשְׂרָאֵל שְׁרוּיִין בְּצַעַר, אַף אֲנִי אֶהְיֶה עִמָּהֶם בְּצַעַר",
          means: "He didn’t sit on a cushion or a pillow. He said: Yisrael is in distress, so I too will be with them in distress." },
        "He could have been comfortable up there, and he chose not to be.",
      ],
      lesson: "Put the two Rashis together. Moshe had already sent someone else to do the hard part, and in the middle of a battle he couldn’t take that back. But he could decide how he would sit. The stone didn’t win the war. It meant that he had handed over the job, but not the worry. Sometimes someone else really is the one doing it: the nurse, the lawyer, the sister who lives closer. We can still choose not to get comfortable while they do.",
      askTheTable: "What have you handed to someone else lately? How would they know that you’re still in it with them?",
    },
  },
];

export function parshaForCalendar(calendarName: string | undefined): Parsha | undefined {
  return PARSHIYOS.find(p => p.calendarName === calendarName);
}
