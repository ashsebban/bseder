// To-dos that come with the app. The code is public, so never write a secret or an unfixed
// security hole here. Don't reuse an id: its tick is saved under it.
export type TodoGroup = "Do next" | "Check" | "Before a big launch";
export interface Todo { id: string; group: TodoGroup; title: string; why: string; url?: string; urlLabel?: string }

export const TODO_GROUPS: TodoGroup[] = ["Do next", "Check", "Before a big launch"];
export const TODOS: Todo[] = [
  { id: "resend-key", group: "Do next", title: "Set up Resend, so people can reset a forgotten password", why: "Until its key is in Railway, someone who forgets their password can’t get back in by themselves.",
    url: "https://resend.com/api-keys", urlLabel: "Resend" },
  { id: "mapbox-key", group: "Before a big launch", title: "Decide about Mapbox, for drive times with traffic", why: "Without its key, drive times to shuls are our own estimates. The first 10,000 a month are free.",
    url: "https://console.mapbox.com/account/access-tokens/", urlLabel: "Mapbox" },
  { id: "mikvah-org-men-keilim", group: "Do next", title: "Ask mikvah.org about men’s and keilim mikvahs", why: "Can their listings say which ones have them? If not, may we show the ones whose notes mention keilim? Tell Claude the answer." },
  { id: "mikvah-org-look", group: "Do next", title: "Send mikvah.org the finder to look at, and ask for their logo", why: "Only admins see their listings until they’ve looked. Then tell Claude to open it.", url: "/mikvahs", urlLabel: "Mikvahs" },
  { id: "google-permissions", group: "Do next", title: "Google Calendar: add the two view-only permissions", why: "On Google’s Data Access page. Tap Save at the bottom when you’re done.",
    url: "https://console.cloud.google.com/auth/scopes", urlLabel: "Data Access" },
  { id: "google-publish", group: "Do next", title: "Google Calendar: add the About and Privacy links, then publish", why: "While the app is in Testing, connections stop after 7 days. The two pages have to be live first.",
    url: "https://console.cloud.google.com/auth/branding", urlLabel: "Branding" },
  { id: "google-keys", group: "Do next", title: "Google Calendar: make the two keys and put them in Railway", why: "The Connect button shows up once they’re in. Never paste them into a chat.",
    url: "https://console.cloud.google.com/auth/clients", urlLabel: "Clients" },
  { id: "google-plans-permission", group: "Do next", title: "Google Calendar: add the permission for copying plans", why: "Add calendar.app.created on Google’s Data Access page, so it’s included when Google verifies the app.",
    url: "https://console.cloud.google.com/auth/scopes", urlLabel: "Data Access" },
  { id: "github-tests-rule", group: "Do next", title: "GitHub: require tests to pass before code goes live", why: "Without it, a change can go live even when its tests fail.",
    url: "https://github.com/ashsebban/bseder/settings/rules", urlLabel: "Repository rules" },

  { id: "try-google-calendar", group: "Check", title: "Connect your own Google Calendar and look at a busy day", why: "It has only been tested against a pretend Google.", url: "/settings?tab=calendar", urlLabel: "Calendar settings" },
  { id: "try-mikvah-directions", group: "Check", title: "Tap Check in Google Maps on a mikvah and see if the trip looks right", why: "Open a mikvah, then Add my appointment. It hasn’t been tried on a real phone.", url: "/mikvahs", urlLabel: "Mikvahs" },
  { id: "check-vayechi", group: "Check", title: "Have someone who learns check the Vayechi dvar Torah", why: "It says Draft until someone has. Tell Claude who checked it.", url: "/shabbos/parsha/vayechi?part=dvar-torah", urlLabel: "Vayechi" },
  { id: "review-quotes", group: "Check", title: "Read the daily quotes and tag them", why: "Nobody sees one until you or a rabbi approves it. They’re under Quotes, in Admin." },
  { id: "rav-goal-lists", group: "Check", title: "Ask a rav about the men’s and women’s goal lists", why: "Which mitzvos we suggest to whom is partly a halachic question." },
  { id: "ask-women", group: "Check", title: "Ask three or four women what they keep track of every week", why: "Some single, some married. If the same answer keeps coming up, that’s the fourth tab." },
  { id: "read-privacy", group: "Check", title: "Read the privacy page and make sure you agree with it", why: "It makes promises in your name." },

  { id: "google-review", group: "Before a big launch", title: "Ask Google to verify the calendar connection", why: "Until then people see a warning, and only 100 can ever connect.",
    url: "https://console.cloud.google.com/auth/verification", urlLabel: "Verification Center" },
  { id: "restore-backup", group: "Before a big launch", title: "Practice restoring a backup", why: "Backups run every night, but a backup counts only once you’ve seen it work." },
  { id: "shulgo-limit", group: "Before a big launch", title: "Ask ShulGo for a higher limit", why: "The whole app shares 2,000 searches a day." },
  { id: "repo-public", group: "Before a big launch", title: "Decide whether the code should stay public", why: "Private is safer, but the tests rule may then need a paid GitHub plan.",
    url: "https://github.com/ashsebban/bseder/settings", urlLabel: "Repository settings" },
  { id: "lawyer-privacy", group: "Before a big launch", title: "Have a lawyer read the privacy page", why: "Fine as it is for a small beta, not for thousands of people." },
];
