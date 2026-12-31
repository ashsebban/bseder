// To-dos that come with the app. The code is public, so never write a secret or an unfixed
// security hole here. Don't reuse an id: its tick is saved under it.
export type TodoGroup = "Do next" | "Check" | "Before a big launch" | "Feature ideas";
export interface Todo { id: string; group: TodoGroup; title: string; why: string; url?: string; urlLabel?: string }

export const TODO_GROUPS: TodoGroup[] = ["Do next", "Check", "Before a big launch", "Feature ideas"];
/** Ideas wait for real users to ask. They aren't work left to do, so they aren't counted. */
export const isIdea = (t: Pick<Todo, "group">) => t.group === "Feature ideas";
export const TODOS: Todo[] = [
  { id: "resend-key", group: "Do next", title: "Set up Resend, so people can reset a forgotten password", why: "Until its key is in Railway, someone who forgets their password can’t get back in by themselves. Resend needs a web address you own to send from. The app expects beseder.app.",
    url: "https://resend.com/domains", urlLabel: "Resend" },
  { id: "godaven-permission", group: "Do next", title: "Ask GoDaven if we may show their times", why: "They’re our backup when ShulGo can’t answer, and we found no official way for apps to use them. If they say no, tell Claude to take GoDaven out.",
    url: "https://www.godaven.com/contact", urlLabel: "Contact GoDaven" },
  { id: "mapbox-key", group: "Before a big launch", title: "Decide about Mapbox, for drive times with traffic", why: "Without its key, drive times to shuls are our own estimates. The first 10,000 a month are free.",
    url: "https://console.mapbox.com/account/access-tokens/", urlLabel: "Mapbox" },
  { id: "mikvah-org-men-keilim", group: "Do next", title: "Ask mikvah.org about men’s and keilim mikvahs", why: "Can their listings say which ones have them? If not, may we show the ones whose notes mention keilim? Tell Claude the answer." },
  { id: "mikvah-org-look", group: "Do next", title: "Send mikvah.org the finder to look at, and ask for their logo", why: "Only admins see their listings until they’ve looked. Then tell Claude to open it.", url: "/mikvahs", urlLabel: "Mikvahs" },
  { id: "google-three-permissions", group: "Do next", title: "Google Calendar: check that all three permissions are listed", why: "On Google’s Data Access page: calendar.events.readonly, calendar.calendarlist.readonly and calendar.app.created. Tap Save at the bottom if you add any.",
    url: "https://console.cloud.google.com/auth/scopes", urlLabel: "Data Access" },

  { id: "try-google-calendar", group: "Check", title: "Look at a busy day with your Google Calendar connected", why: "Our tests use a pretend Google, so only you can see if your real events look right.", url: "/settings?tab=calendar", urlLabel: "Calendar settings" },
  { id: "try-mikvah-directions", group: "Check", title: "Tap Check in Google Maps on a mikvah and see if the trip looks right", why: "Open a mikvah, then Add my appointment. It hasn’t been tried on a real phone.", url: "/mikvahs", urlLabel: "Mikvahs" },
  { id: "check-divrei-torah", group: "Check", title: "Have someone who learns check the divrei Torah", why: "Vayechi, Shemos, Va’era, Bo and Beshalach each say Draft until someone has. Tell Claude who checked which.", url: "/shabbos/parsha/shemos?part=dvar-torah", urlLabel: "Shemos" },
  { id: "review-quotes", group: "Check", title: "Read the daily quotes and tag them", why: "Nobody sees one until you or a rabbi approves it. They’re under Quotes, in Admin." },
  { id: "rav-goal-lists", group: "Check", title: "Ask a rav about the men’s and women’s goal lists", why: "Which mitzvos we suggest to whom is partly a halachic question." },
  { id: "rav-kashrus-basics", group: "Check", title: "Ask a rav about the cookbook’s kashrus rules", why: "No dairy or meat challah, no meat fish, no dairy cholent, and a remark when meat, dairy or fish are written together." },
  { id: "ask-women", group: "Check", title: "Ask three or four women what they keep track of every week", why: "Some single, some married. If the same answer keeps coming up, that’s the fourth tab." },
  { id: "read-privacy-people", group: "Check", title: "Read the People part of the privacy page and make sure you agree", why: "It changed on December 30. Whoever shares a Shabbos plan now sees the allergies and food needs you wrote for its guests. The page makes promises in your name.", url: "/privacy", urlLabel: "Privacy page" },
  { id: "try-shared-allergies", group: "Check", title: "With your wife, check that you see each other’s guest allergies", why: "Our tests use pretend accounts. Write one on a guest’s card, then she reloads Shabbos, Meals. It should show above the menu.", url: "/shabbos?show=meals", urlLabel: "Meals" },

  { id: "google-review", group: "Before a big launch", title: "Ask Google to verify the calendar connection", why: "The app is published, but until Google checks it people see a warning, and only 100 can ever connect. First add the links to /about and /privacy on the Branding page.",
    url: "https://console.cloud.google.com/auth/verification", urlLabel: "Verification Center" },
  { id: "restore-backup", group: "Before a big launch", title: "Practice restoring a backup", why: "Backups run every night, but a backup counts only once you’ve seen it work." },
  { id: "railway-alerts", group: "Before a big launch", title: "Turn on Railway alerts", why: "Nothing tells you now if the app runs low on memory or the database fills up. Claude can set them up.",
    url: "https://railway.com/dashboard", urlLabel: "Railway" },
  { id: "shulgo-limit", group: "Before a big launch", title: "Ask ShulGo for a higher limit", why: "The whole app shares 2,000 searches a day. Usage, in Admin, shows how many we use. Ask too if we may keep their times saved." },
  { id: "repo-public", group: "Before a big launch", title: "Decide whether the code should stay public", why: "Private is safer, but the tests rule may then need a paid GitHub plan.",
    url: "https://github.com/ashsebban/bseder/settings", urlLabel: "Repository settings" },
  { id: "lawyer-privacy", group: "Before a big launch", title: "Have a lawyer read the privacy page", why: "Fine as it is for a small beta, not for thousands of people." },

  { id: "idea-connect", group: "Feature ideas", title: "Connect accounts, and offer your husband or wife the family", why: "Built and tested, then bookmarked on December 30 until there are more users. They’d be asked “Is this your family?” and get cards with only names and how they’re related. To bring it back, tell Claude to update pull request 174.",
    url: "https://github.com/ashsebban/bseder/pull/174", urlLabel: "The saved work" },
  { id: "idea-ask", group: "Feature ideas", title: "Ask someone for their info", why: "A button that asks a guest what they can’t eat, or for their phone or address, and they send it themselves. A text does this today. Build it if real hosts ask, starting with “Anything you can’t eat?”" },
  { id: "idea-rsvp", group: "Feature ideas", title: "Shabbos invites with yes or no", why: "Guests answer in Beseder, and you see who’s coming. It needs phone notifications to be worth it. Text an invite does the job for now." },
  { id: "idea-merge", group: "Feature ideas", title: "Combine two cards", why: "For one person who is in People twice, such as “Tatty” and “Yaakov Klein”." },
  { id: "idea-served", group: "Feature ideas", title: "What you served last time", why: "On a guest’s card, so they don’t get the same kugel every time." },
];
