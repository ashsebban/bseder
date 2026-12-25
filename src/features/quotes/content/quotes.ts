// The daily quotes. Read docs/QUOTES.md before adding one. The repo is public.
// Nobody sees a quote until an admin tags it Reviewed or Confirmed on the admin page, and changing
// its words here takes the tag off again.
export type Voice = "avos" | "gemara" | "tanach" | "rambam" | "sephardi" | "chassidus" | "chabad" | "mussar" | "israel";
export interface Quote {
  /** Never change or reuse one: tags are saved under it. */
  id: string;
  /** Their words, in our plain English. Stories are retold. */
  text: string;
  who?: string;
  source: string;
  url?: string;
  /** Optional. Ours, unless noteBy names who it comes from. */
  note?: string;
  noteBy?: string;
  voices: Voice[];
  /** Shown only on Fridays. */
  friday?: true;
}

const SEFARIA = "https://www.sefaria.org/";
const BARTENURA = "Bartenura";
type Extra = Partial<Pick<Quote, "note" | "noteBy" | "friday">>;
const ours = (note: string): Extra => ({ note });
const bartenura = (note: string): Extra => ({ note, noteBy: BARTENURA });
const friday = (note?: string): Extra => ({ note, friday: true });
// Mishnah numbers follow Sefaria, so that the link opens the same one. Printed editions differ a little.
const avos = (at: string, id: string, who: string, text: string, extra: Extra = {}): Quote =>
  ({ id: `avos-${id}`, text, ...(who && { who }), source: `Pirkei Avos ${at}`, url: `${SEFARIA}Pirkei_Avot.${at.replace(":", ".")}`, voices: ["avos"], ...extra });
const gemara = (source: string, ref: string, id: string, text: string, extra: Extra & { who?: string } = {}): Quote =>
  ({ id: `gemara-${id}`, text, source, url: SEFARIA + ref, voices: ["gemara"], ...extra });
const from = (voices: Voice[], who: string, source: string, ref: string | null, id: string, text: string, extra: Extra = {}): Quote =>
  ({ id, text, who, source, ...(ref && { url: ref.startsWith("http") ? ref : SEFARIA + ref }), voices, ...extra });
const mishlei = (at: string, id: string, text: string, note?: string) => from(["tanach"], "Shlomo HaMelech", `Mishlei ${at}`, `Proverbs.${at.replace(":", ".")}`, `mishlei-${id}`, text, note ? ours(note) : {});
const tzedakah = (at: string, id: string, text: string, note: string) => from(["rambam", "sephardi"], "Rambam", `Gifts to the Poor ${at}`, `Mishneh_Torah%2C_Gifts_to_the_Poor.${at.replace(":", ".")}`, `rambam-${id}`, text, ours(note));
const teshuvah = (at: string, id: string, text: string, note?: string) => from(["rambam", "sephardi"], "Rambam", `Laws of Teshuvah ${at}`, `Mishneh_Torah%2C_Repentance.${at.replace(":", ".")}`, `rambam-${id}`, text, note ? ours(note) : {});
const nachman = (at: string, ref: string, id: string, text: string, note?: string) => from(["chassidus"], "Rebbe Nachman", `Likutei Moharan ${at}`, ref, `nachman-${id}`, text, note ? ours(note) : {});
const tanya = (chapter: number, id: string, text: string, note?: string) => from(["chassidus", "chabad"], "The Alter Rebbe", `Tanya, chapter ${chapter}`, `Tanya%2C_Part_I%3B_Likkutei_Amarim.${chapter}`, `tanya-${id}`, text, note ? ours(note) : {});

export const QUOTES: Quote[] = [
  // ── Pirkei Avos ──
  avos("1:6", "buy-a-friend", "Yehoshua ben Perachya", "Find yourself a teacher. Buy yourself a friend.", bartenura("He takes “buy” seriously. A good friend is worth spending on.")),
  avos("1:6", "benefit-of-the-doubt", "Yehoshua ben Perachya", "Give every person the benefit of the doubt.", ours("You know why you were late. They had a reason too.")),
  avos("1:10", "love-work", "Shemaya", "Love work. Hate being in charge."),
  avos("1:12", "chase-peace", "Hillel", "Love peace, and chase it.", bartenura("How Aharon did it: he’d visit each side privately and say, “He feels terrible about the fight.”")),
  avos("1:13", "big-name", "Hillel", "Chase a big name and you lose your name.", ours("Followers aren’t the same as a reputation.")),
  avos("1:14", "if-not-now", "Hillel", "If I’m not for me, who is? If I’m only for me, what am I? And if not now, when?", ours("Three questions. Most of us are stuck on the third.")),
  avos("1:15", "say-little", "Shammai", "Say little. Do a lot.", bartenura("Like Avraham, who offered his guests a little bread and then served them a calf.")),
  avos("1:15", "warm-face", "Shammai", "Greet every person with a warm face.", ours("Yes, Shammai. The strict one.")),
  avos("1:17", "doing", "Shimon ben Gamliel", "Learning about it isn’t the main thing. Doing it is.", ours("What do you already know that you haven’t done yet?")),
  avos("1:17", "silence", "Shimon ben Gamliel", "I grew up around the wisest people, and I never found anything better than silence.", bartenura("Especially when someone insults you.")),
  avos("2:4", "when-i-have-time", "Hillel", "Don’t say “I’ll learn when I have time.” You may never have time.", ours("He said this about 2,000 years before phones.")),
  avos("2:5", "shy", "Hillel", "Shy people don’t learn, and impatient people can’t teach.", bartenura("Someone too embarrassed to ask stays stuck with his question.")),
  avos("2:5", "be-the-mensch", "Hillel", "Where nobody is being a mensch, you be one.", bartenura("If nobody else there can lead, you step up.")),
  avos("2:8", "what-you-were-made-for", "Rabban Yochanan ben Zakkai", "If you’ve learned a lot, don’t pat yourself on the back. It’s what you were made for.", ours("Who taught you the best thing you know?")),
  avos("2:10", "friends-honor", "Rabbi Eliezer", "Care about your friend’s honor like it’s your own.", ours("Even when he’s not in the room?")),
  avos("2:10", "one-day-before", "Rabbi Eliezer", "Do teshuvah one day before you die.", { note: "His students asked, “Does anyone know which day that is?” “All the more reason,” he said. “Do it today.”", noteBy: "Shabbos 153a" }),
  avos("2:13", "davening", "Rabbi Shimon", "When you daven, don’t just get it over with.", bartenura("Not like a chore you want off your back.")),
  avos("2:13", "not-a-bad-person", "Rabbi Shimon", "Don’t think of yourself as a bad person.", bartenura("Someone who decides he’s bad ends up acting like it.")),
  avos("2:15", "day-is-short", "Rabbi Tarfon", "The day is short, there’s a lot to do, and the workers are lazy.", ours("He’d met us.")),
  avos("2:16", "not-allowed-to-quit", "Rabbi Tarfon", "You don’t have to finish the job. You’re also not allowed to quit."),
  avos("3:11", "people-are-happy", "Rabbi Chanina ben Dosa", "If people are happy with you, Hashem is happy with you."),
  avos("3:14", "welcome-with-joy", "Rabbi Yishmael", "Welcome every person with joy."),
  avos("3:16", "hashems-image", "Rabbi Akiva", "A person is precious, made in Hashem’s image."),
  avos("3:17", "foreseen", "Rabbi Akiva", "Everything is foreseen, and the choice is yours.", ours("People have been working on that one ever since.")),
  avos("3:19", "big-branches", "Rabbi Elazar ben Azariah", "More wisdom than good deeds is a tree with big branches and small roots. One wind and it’s over."),
  avos("4:1", "who-is-wise", "Ben Zoma", "Who is wise? Someone who learns from everyone.", bartenura("Even from people younger than him, because he isn’t worried about his honor.")),
  avos("4:1", "who-is-rich", "Ben Zoma", "Who is rich? Someone happy with what he has.", ours("Some billionaires don’t make the list.")),
  avos("4:1", "who-is-strong", "Ben Zoma", "Who is strong? Someone who can control himself.", ours("The text you didn’t send counts as a workout.")),
  avos("4:2", "pulls-the-next", "Ben Azzai", "One mitzvah pulls the next one along."),
  avos("4:3", "has-his-hour", "Ben Azzai", "Don’t look down on anyone. Every person has his hour."),
  avos("4:8", "agree-with-me", "Rabbi Yishmael", "Don’t say “You have to agree with me.”", bartenura("He’s talking to judges. Even if you’re the expert.")),
  avos("4:13", "good-name", "Rabbi Shimon", "There are three crowns: Torah, kehunah and kingship. A good name beats all of them."),
  avos("4:15", "first-to-say-hello", "Rabbi Masya ben Charash", "Be the first to say hello."),
  avos("4:15", "tail-of-a-lion", "Rabbi Masya ben Charash", "Better to be the tail of a lion than the head of a fox."),
  avos("4:17", "one-hour", "Rabbi Yaakov", "One hour of teshuvah and good deeds here is better than all of the next world. And one hour of bliss there is better than everything here.", ours("Both, in the same mishnah.")),
  avos("4:18", "calm-down", "Rabbi Shimon ben Elazar", "Don’t try to calm your friend down while he’s angry.", ours("In all of history, “calm down” has never worked.")),
  avos("4:20", "the-jug", "Rabbi", "Don’t look at the jug. Look at what’s in it. Some new jugs hold old wine, and some old jugs hold nothing."),
  avos("4:21", "out-of-the-world", "Rabbi Elazar HaKappar", "Jealousy, craving and chasing honor take a person out of the world.", ours("He described social media pretty well.")),
  avos("5:8", "i-didnt-hear", "", "A wise person doesn’t interrupt. And if he didn’t hear, he says “I didn’t hear.”"),
  avos("5:11", "mine-is-mine", "", "“What’s mine is mine, what’s yours is yours.” Some say that’s average. Some say that’s Sodom.", bartenura("Get used to saying no, and you’ll say it even when helping costs you nothing.")),
  avos("5:12", "hard-to-anger", "", "Hard to make angry and easy to calm down. That’s a chassid.", ours("It doesn’t say he never gets angry.")),
  avos("5:15", "credit-for-going", "", "Someone who goes to the beis medrash but doesn’t do still gets credit for going.", ours("Just showing up is worth something.")),
  avos("5:16", "strainer", "", "Some listeners are like a strainer. It lets out the wine and keeps the dregs.", bartenura("He hears a whole shiur and comes home with the small talk.")),
  avos("5:17", "love-that-depends", "", "Love that depends on something ends when that something ends."),
  avos("5:18", "argument", "", "An argument for the sake of Heaven will last.", bartenura("Like Hillel and Shammai. The goal was the truth.")),
  avos("5:21", "leopard", "Yehuda ben Teima", "Be bold as a leopard, light as an eagle, fast as a deer and strong as a lion to do what your Father in Heaven wants.", ours("Some mornings it takes all four to get out of bed.")),
  avos("5:24", "effort", "Ben Hei Hei", "The reward matches the effort."),

  // ── Gemara ──
  gemara("Taanis 23a", "Taanit.23a", "carob", "Choni sees a man planting a carob tree. “How long until it grows fruit?” “Seventy years.” “You think you’ll be here?” “I found carob trees when I got here. Someone planted them for me.”"),
  gemara("Shabbos 31a", "Shabbat.31a", "400-zuz", "A man bets 400 zuz that he can make Hillel angry. He keeps interrupting him before Shabbos with ridiculous questions. Hillel answers every one, and the man loses his bet.", ours("Hillel tells him: better you lose 400 than I lose my temper.")),
  gemara("Shabbos 31a", "Shabbat.31a", "one-foot", "“Teach me the whole Torah while I stand on one foot.” Hillel: “What you hate, don’t do to someone else. The rest is commentary. Now go learn it.”", ours("People forget the last part.")),
  gemara("Shabbos 31a", "Shabbat.31a", "honest-in-business", "The first thing you’re asked in Heaven: “Were you honest in business?”", { who: "Rava" }),
  gemara("Eruvin 53b", "Eruvin.53b", "short-but-long", "A boy at a crossroads tells Rabbi Yehoshua: “This road is short but long. That one is long but short.” He takes the short one, and gardens block the way into the city.", ours("What shortcut is taking you forever?")),
  gemara("Eruvin 53b", "Eruvin.53b", "path-in-the-field", "Rabbi Yehoshua cuts through a field. A little girl says, “That’s a field.” “But there’s a path here.” “Yes. Thieves like you made it.”", ours("He tells the story himself, about the few people who ever beat him.")),
  gemara("Taanis 22a", "Taanit.22a", "comedians", "Eliyahu HaNavi points out two men in the market who have a share in the World to Come. What do they do? They’re comedians. They cheer up sad people, and make peace between people who are fighting.", ours("Who could use a laugh from you today?")),
  gemara("Brachos 60b", "Berakhot.60b", "for-the-good", "No one in town will give Rabbi Akiva a room. He sleeps in a field. His lamp blows out, and he loses his rooster and his donkey. “Whatever Hashem does is for the good.” That night an army captures the town.", ours("He said it before he knew how the story ended.")),
  gemara("Makkos 24b", "Makkot.24b", "the-fox", "The rabbis see a fox walk out of the ruins of the Holy of Holies. They cry. Rabbi Akiva laughs: “If the sad prophecy came true, so will the happy one.”", ours("They told him, “Akiva, you’ve comforted us.”")),
  gemara("Taanis 23a", "Taanit.23a", "rain", "Choni prays for rain and gets a drizzle. “That’s not what I asked for.” He gets a storm. “Not that either.” Then he asks for rain of blessing."),
  gemara("Taanis 23a", "Taanit.23a", "friends-or-death", "Give me friends or give me death.", ours("People were saying it more than a thousand years before Patrick Henry had his version.")),
  gemara("Shabbos 10b", "Shabbat.10b", "favorites", "Never play favorites with your children. Yaakov gave Yosef a little extra fabric, and the whole family ended up in Egypt."),
  gemara("Shabbos 10b", "Shabbat.10b", "tell-him", "If you give a friend a gift, tell him."),
  gemara("Brachos 10a", "Berakhot.10a", "beruria", "Some thugs were making Rabbi Meir’s life miserable, so he prayed for them to die. His wife Beruria said, “The pasuk says sins should end, not sinners. Pray that they change.” He did, and they did."),
  gemara("Brachos 10a", "Berakhot.10a", "sword", "Even with a sharp sword on your neck, don’t stop asking for mercy."),
  gemara("Brachos 17a", "Berakhot.17a", "never-first", "Nobody ever managed to say hello to Rabban Yochanan ben Zakkai first. Not even a stranger in the market."),
  gemara("Brachos 17a", "Berakhot.17a", "city-and-field", "I’m one of Hashem’s creatures, and so is my neighbor. My work is in the city, his is in the field.", { who: "The rabbis of Yavneh" }),
  gemara("Brachos 17a", "Berakhot.17a", "a-lot-or-a-little", "One person does a lot and another does a little. It’s the same, as long as his heart is aimed at Heaven.", { who: "The rabbis of Yavneh" }),
  gemara("Brachos 17a", "Berakhot.17a", "answer-gently", "Answer gently, and make peace with your family and with everyone, even a stranger in the market.", { who: "Abaye" }),
  gemara("Brachos 17a", "Berakhot.17a", "guard-my-tongue", "My God, guard my tongue from evil.", { who: "Mar, the son of Ravina", note: "It’s at the end of every Amidah. It started as one man’s own prayer." }),
  gemara("Brachos 5b", "Berakhot.5b", "give-me-your-hand", "Rabbi Yochanan visits a sick friend. “Do you want this suffering?” “Not it, and not the reward for it.” “Give me your hand.” He gave him his hand, and he got up."),
  gemara("Brachos 5b", "Berakhot.5b", "prisoner", "Rabbi Yochanan used to lift sick people up. When he got sick, someone else had to lift him. Why couldn’t he do it himself? “A prisoner can’t free himself from prison.”"),
  gemara("Taanis 7a", "Taanit.7a", "from-my-students", "I learned a lot from my teachers, more from my friends, and the most from my students.", { who: "Rabbi Chanina" }),
  gemara("Taanis 7a", "Taanit.7a", "small-stick", "A small stick lights a big log.", { who: "Rav Nachman bar Yitzchak", note: "He was talking about young students and their teachers." }),
  gemara("Taanis 7a", "Taanit.7a", "clay-jars", "“Such beautiful wisdom in such an ugly man,” the emperor’s daughter tells Rabbi Yehoshua. “What does your father keep his wine in?” “Clay jars.” “You should use gold and silver.” She did, and the wine went sour."),
  gemara("Taanis 21a", "Taanit.21a", "gam-zu", "Nachum is sent to the emperor with a chest of jewels. Thieves swap them for dirt. “This too is for the good,” he says.", ours("They nicknamed him after it: Nachum Ish Gam Zu.")),
  gemara("Sanhedrin 37a", "Sanhedrin.37a", "one-life", "Whoever saves one life in Israel, it’s as if he saved a whole world."),
  gemara("Sanhedrin 37a", "Sanhedrin.37a", "coins", "A person stamps a hundred coins with one stamp, and they all come out the same. Hashem stamps every person with Adam’s stamp, and no two are alike."),
  gemara("Sanhedrin 37a", "Sanhedrin.37a", "for-me", "Every person has to say, “The world was created for me.”"),
  gemara("Sanhedrin 37a", "Sanhedrin.37a", "one-father", "Why did Hashem start with one person? So nobody could say, “My father is greater than yours.”"),
  gemara("Sanhedrin 37a", "Sanhedrin.37a", "who-will-pray", "Rabbi Zeira was friendly with the thugs on his street, and the other rabbis didn’t like it. When he died, the thugs said, “Who’s going to pray for us now?” And they changed."),
  gemara("Nedarim 50a", "Nedarim.50a", "straw", "Rabbi Akiva and his wife were so poor that they slept in straw. A man came to the door: “My wife had a baby, and I don’t even have straw.” “See?” said Rabbi Akiva. “Some people don’t even have straw.”", ours("The man at the door was Eliyahu HaNavi.")),
  gemara("Nedarim 50a", "Nedarim.50a", "it-is-hers", "Rabbi Akiva comes home a great teacher, with thousands of students. His wife comes to greet him, and they try to push her away. “Leave her,” he says. “What’s mine and what’s yours is hers.”"),
  gemara("Shabbos 127b", "Shabbat.127b", "the-worker", "After three years, a worker asks for his pay. “I have no money.” No land, no animals, no blankets either. Later the boss pays him in full and asks, “What did you think of me?” He had found a good reason for every single excuse.", ours("“The way you judged me,” said the boss, “may Hashem judge you.”")),
  gemara("Shabbos 33b", "Shabbat.33b", "back-to-the-cave", "After years of learning in a cave, Rabbi Shimon sees people out farming. “They give up eternal life for this?” Everything he looks at burns. A voice from Heaven sends him back into the cave."),

  // ── Mishlei ──
  mishlei("15:1", "gentle-answer", "A gentle answer turns away anger."),
  mishlei("15:13", "happy-heart", "A happy heart lights up the face."),
  mishlei("15:17", "vegetables", "Better a plate of vegetables with love than a fat steak with hatred."),
  mishlei("15:22", "advice", "Plans fall apart without advice."),
  mishlei("15:23", "right-time", "The right word at the right time. How good is that?"),
  mishlei("15:30", "good-news", "Good news is good for your bones."),
  mishlei("27:1", "tomorrow", "Don’t brag about tomorrow. You don’t know what today will bring."),
  mishlei("27:2", "someone-else", "Let someone else praise you, not your own mouth."),
  mishlei("27:6", "friends-wounds", "You can trust a friend who hurts you more than an enemy who kisses you."),
  mishlei("27:7", "honeycomb", "A full person steps on honeycomb. To a hungry person, even bitter is sweet."),
  mishlei("27:10", "close-neighbor", "Better a neighbor who’s close than a brother who’s far."),
  mishlei("27:14", "early-morning", "Bless your friend in a loud voice early in the morning, and he’ll take it as a curse.", "Shlomo HaMelech was not a morning person."),
  mishlei("27:17", "iron", "Iron sharpens iron, and people sharpen each other."),
  mishlei("27:19", "like-water", "Like a face reflected in water, one heart reflects another."),

  // ── Rambam and Sephardi voices ──
  tzedakah("10:2", "never-poor", "No one ever became poor from giving tzedakah.", "And he was good with numbers."),
  tzedakah("10:4", "sour-face", "Give a thousand gold coins with a sour face, and you’ve lost the mitzvah.", "And if you have nothing to give? Then give a kind word, he says."),
  tzedakah("10:7", "highest-level", "The highest level of tzedakah is a loan, a partnership or a job, so he won’t need to ask again.", "Do you know anyone looking for work?"),
  tzedakah("10:11", "before-he-asks", "Giving before he asks is a higher level than giving after.", "He lists eight levels. This is the fifth from the top."),
  tzedakah("10:13", "less-with-a-smile", "Giving less than you should, with a smile, is a higher level than giving while you’re sad about it.", "Those are the last two of his eight levels."),
  from(["rambam", "sephardi"], "Rambam", "Laws of Character 1:4", "Mishneh_Torah%2C_Human_Dispositions.1.4", "rambam-not-numb", "Don’t be quick to get angry. But don’t be like a dead person who feels nothing, either."),
  teshuvah("7:4", "as-if-never", "Someone who does teshuvah is as loved by Hashem as if he had never done anything wrong."),
  teshuvah("7:6", "brings-close", "Teshuvah brings close the ones who were far."),
  teshuvah("7:8", "dont-remind", "It’s a real sin to tell someone who changed, “Remember what you used to do.”"),
  from(["sephardi", "mussar"], "Rav Eliezer Papo", "Pele Yoetz, Truth", "Pele_Yoetz", "pele-liar", "A liar isn’t believed even when he tells the truth."),
  from(["sephardi", "mussar"], "Rav Eliezer Papo", "Pele Yoetz, Truth", "Pele_Yoetz", "pele-before-you-speak", "Think before a word leaves your mouth. After that, you’re bound by it.", ours("The same goes for the send button.")),
  from(["sephardi", "mussar"], "Rav Eliezer Papo", "Pele Yoetz, Wronging", "Pele_Yoetz", "pele-words", "Hurting someone with words is worse than cheating him out of money.", ours("Money can be paid back.")),

  // ── Chassidus ──
  nachman("II, 48", "Likutei_Moharan%2C_Part_II.48.2", "narrow-bridge", "A person has to cross a very, very narrow bridge. The main thing is not to be afraid at all.", "You can also read the Hebrew as “don’t scare yourself.”"),
  nachman("282", "Likutei_Moharan.282", "good-in-others", "Look for a little bit of good in every person, even someone who seems completely bad.", "He says that finding it can actually change them."),
  nachman("282", "Likutei_Moharan.282", "good-in-yourself", "And find a little bit of good in yourself, too.", "Which one is harder for you?"),
  nachman("II, 112", "Likutei_Moharan%2C_Part_II.112", "you-can-fix", "If you believe you can ruin things, believe you can fix them."),
  nachman("II, 24", "Likutei_Moharan%2C_Part_II.24", "always-happy", "It’s a great mitzvah to always be happy."),
  nachman("II, 24", "Likutei_Moharan%2C_Part_II.24", "be-silly", "Make yourself happy any way you can, even by being silly.", "From a very serious sefer."),
  nachman("II, 24", "Likutei_Moharan%2C_Part_II.24", "one-hour", "Set aside an hour of the day for a broken heart. The rest of the day, be happy."),
  tanya(26, "wrestlers", "Two people wrestle. If the stronger one is lazy and heavy, he loses.", "He’s talking about you and your yetzer hara."),
  tanya(26, "sadness", "Sadness isn’t good in itself. The good is what comes after it."),
  tanya(26, "at-work", "If you’re in the middle of work and you suddenly start worrying about your sins, push it away. That’s a trick to bring you down.", "He says to give those worries their own set time."),
  tanya(30, "his-place", "Don’t judge someone until you’ve been in his place. His job may keep him in the market all day, and yours may not.", "The first part is Hillel’s, from Pirkei Avos."),
  tanya(32, "same-root", "If the body comes first for you, real love between people can’t last. Souls all come from one place."),
  tanya(32, "cords-of-love", "Draw people close with thick ropes of love. And if it doesn’t work? You haven’t lost the mitzvah of loving them."),

  // ── Mussar ──
  from(["mussar"], "Ramchal", "Mesillas Yesharim, introduction", "Mesillat_Yesharim%2C_Introduction", "ramchal-remind", "I didn’t write this to teach people what they don’t know. I wrote it to remind them of what they do."),
  from(["mussar"], "Ramchal", "Mesillas Yesharim, introduction", "Mesillat_Yesharim%2C_Introduction", "ramchal-obvious", "The more obvious something is, the easier it is to forget."),

  // ── Fridays ──
  gemara("Shabbos 10b", "Shabbat.10b", "treasure-house", "“I have a good gift in My treasure house,” Hashem tells Moshe, “and its name is Shabbos.”", friday()),
  gemara("Shabbos 119a", "Shabbat.119a", "queen", "Every Friday, Rabbi Chanina wrapped himself in his cloak and said, “Come, let’s go greet Queen Shabbos.”", friday()),
  gemara("Shabbos 119a", "Shabbat.119a", "spice", "“Why does your Shabbos food smell so good?” asks the emperor. “We have a spice called Shabbos.” “Give me some.” “It only works if you keep it.”", friday("That’s why Tuesday’s cholent isn’t the same.")),
  gemara("Shabbos 119a", "Shabbat.119a", "salted-the-fish", "The greatest rabbis got ready for Shabbos with their own hands. Rava salted the fish. Rav Chisda chopped the beets.", friday("What’s your Friday job?")),
  gemara("Shabbos 119a", "Shabbat.119a", "pearl", "Yosef always buys the best fish for Shabbos. One Friday he cuts one open and finds a pearl. “Whoever lends to Shabbos, Shabbos pays him back.”", friday()),
  { ...avos("5:7", "first-friday", "", "Ten things were created on the first Friday, right before dark. The rainbow and the manna were two of them."), friday: true, note: "Almost Shabbos, and there was still a rainbow to make." },
  gemara("Shabbos 33b", "Shabbat.33b", "myrtles", "Rabbi Shimon comes out of the cave on a Friday afternoon. He sees an old man running with two bunches of sweet-smelling branches. “What are they for?” “For Shabbos.” And he felt better about the world.", friday()),
  gemara("Beitzah 16a", "Beitzah.16a", "extra-soul", "Hashem gives a person an extra soul when Shabbos comes in, and takes it back when Shabbos goes out.", friday()),
  gemara("Beitzah 16a", "Beitzah.16a", "shammais-shopping", "All week Shammai shopped for Shabbos. He’d find something good and save it. If he found something better, he’d save that and eat the first one.", friday("So he ate well all week, in honor of Shabbos.")),
  gemara("Beitzah 16a", "Beitzah.16a", "not-in-the-budget", "What you’ll earn this year is set on Rosh Hashanah, except for what you spend on Shabbos and Yom Tov. Spend more, and you’re given more.", friday()),

  // ── Israel ──
  from(["israel"], "David Ben-Gurion", "CBS interview, October 5, 1956", null, "israel-ben-gurion-miracles", "In Israel, in order to be a realist you must believe in miracles."),
  from(["israel"], "Theodor Herzl", "Title page of Altneuland, 1902", "https://www.gutenberg.org/ebooks/77162", "israel-herzl", "If you will it, it is no fairy tale.", ours("The country was founded 46 years later.")),
  from(["israel"], "Golda Meir", "My Life, 1975", null, "israel-golda-past", "One cannot and must not try to erase the past merely because it does not fit the present."),
];
