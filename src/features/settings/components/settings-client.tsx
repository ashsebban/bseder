"use client";

import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Eye, EyeOff, ChevronRight, ChevronLeft, BookOpen, CalendarDays, Target, MapPin, ShieldCheck, UserRound, LogOut, Search, ListChecks, Globe, Sunset } from "lucide-react";
import { AppearanceEditor } from "./appearance-editor";
import { MenuTabsEditor } from "./menu-tabs-editor";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DevicePreferencesEditor } from "@/features/settings/components/device-preferences-editor";
import { Card } from "@/components/ui/card";
import { GoogleCalendarSettings } from "@/features/google-calendar/components/google-calendar-settings";
import { updateProfile, changePassword, deleteAccount } from "@/features/settings/actions/settings-actions";
import {SettingsChoice,SettingsToggle,SettingsGroup} from "@/features/settings/components/settings-fields";
import { CalendarLocationField } from "@/features/settings/components/calendar-location-field";
import { MyJudaismEditor } from "@/features/settings/components/my-judaism-editor";

import { useSyncedCalendarPreferences } from "@/features/settings/hooks/use-synced-calendar-preferences";
import { cn } from "@/lib/cn";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { clearScopedPlannerStorage } from "@/lib/user-scoped-browser-storage";

const TABS = ["Account","Appearance","Location","My Judaism","Zmanim","Calendar","Planning","Goals","Shuls","Security"] as const;
const MENU={Appearance:{title:"Appearance",icon:Sunset,description:"Color themes, display mode & main menu",tone:"bg-brand-soft text-brand"},Account:{title:"Your account",icon:UserRound,description:"Profile and account",tone:"bg-brand-soft text-brand"},Location:{title:"Location & time",icon:Globe,description:"Calendar city, GPS, ZIP & clock format",tone:"theme-secondary"},"My Judaism":{title:"Minhag & tradition",icon:BookOpen,description:"Your prayer tradition",tone:"theme-tertiary"},Zmanim:{title:"Zmanim & Shabbos",icon:Sunset,description:"Havdalah and halachic time display",tone:"theme-tertiary"},Calendar:{title:"Calendar",icon:CalendarDays,description:"Dates, holidays & week layout",tone:"bg-brand-soft text-brand"},Planning:{title:"Daily planning",icon:ListChecks,description:"Schedule, tasks, notebook & inspiration",tone:"theme-secondary"},Goals:{title:"Progress & motivation",icon:Target,description:"Streaks, progress, goals layout & dates",tone:"theme-secondary"},Shuls:{title:"Finding a minyan",icon:MapPin,description:"Search, map, prayer & travel preferences",tone:"theme-secondary"},Security:{title:"Security & sign-in",icon:ShieldCheck,description:"Password and sign-in methods",tone:"bg-slate-100 text-slate-600"}};
type Tab = (typeof TABS)[number];

const SETTING_INDEX: {tab: Tab; label: string; keywords?: string; fallback?: string}[] = [
  {tab:"Appearance",label:"Main menu",keywords:"bottom bar tabs pages navigation customize order Mikvahs Shuls"},
  {tab:"Appearance",label:"Display mode",keywords:"dark light system"},
  {tab:"Appearance",label:"Color theme",keywords:"palette colors premium"},
  {tab:"Account",label:"Profile",keywords:"display name email account"},
  {tab:"Account",label:"Danger zone",keywords:"delete account"},
  {tab:"Security",label:"Sign-in methods",keywords:"Google login"},
  {tab:"Security",label:"Password",keywords:"change reset security"},
  {tab:"Location",label:"Planning location",keywords:"city GPS ZIP timezone time zone address home"},
  {tab:"Location",label:"Clock format",keywords:"12-hour 24-hour time AM PM"},
  {tab:"My Judaism",label:"I am a",keywords:"man woman male female gender goals"},
  {tab:"My Judaism",label:"Nusach",keywords:"minhag tradition Sephardi Ashkenaz Chabad Sfard"},
  {tab:"Zmanim",label:"Calculation method",keywords:"Havdalah Shabbos Shabbat sunset nightfall"},
  {tab:"Zmanim",label:"End of Shabbos",keywords:"Havdalah 42 50 72 minutes nightfall",fallback:"Shabbos ends"},
  {tab:"Zmanim",label:"Next zman countdown",keywords:"prayer times"},
  {tab:"Zmanim",label:"Show halachic time periods",keywords:"timeline colors"},
  {tab:"Calendar",label:"Open calendar on",keywords:"default view day week month"},
  {tab:"Calendar",label:"First day of the week",keywords:"Sunday Monday week starts"},
  {tab:"Calendar",label:"Show adjacent month dates",keywords:"outside month days"},
  {tab:"Calendar",label:"Hebrew dates"},
  {tab:"Calendar",label:"Compact Hebrew dates",keywords:"month grid"},
  {tab:"Calendar",label:"Highlight Shabbos",keywords:"Saturday shading"},
  {tab:"Calendar",label:"Jewish holiday labels",keywords:"month events"},
  {tab:"Calendar",label:"Monthly goal progress",keywords:"month bars planned completion"},
  {tab:"Calendar",label:"Weekly parsha"},
  {tab:"Calendar",label:"Rosh Chodesh"},
  {tab:"Calendar",label:"Modern Jewish holidays"},
  {tab:"Calendar",label:"Google Calendar",keywords:"sync connect events Gmail copy plans send"},
  {tab:"Planning",label:"Time grid interval",keywords:"snap timeline"},
  {tab:"Planning",label:"New task duration",keywords:"schedule minutes"},
  {tab:"Planning",label:"Missed tasks",keywords:"forgive hide"},
  {tab:"Planning",label:"Open schedule at",keywords:"now morning first task jump"},
  {tab:"Planning",label:"Expand daily checklist"},
  {tab:"Planning",label:"Expand completed tasks"},
  {tab:"Planning",label:"Daily notebook",keywords:"notes"},
  {tab:"Planning",label:"Daily inspiration"},
  {tab:"Goals",label:"Show Hebrew date ranges",keywords:"seasonal"},
  {tab:"Goals",label:"Date display",keywords:"Hebrew English",fallback:"Seasonal goal dates"},
  {tab:"Goals",label:"Include Hebrew year",fallback:"Seasonal goal dates"},
  {tab:"Goals",label:"Show streaks",keywords:"motivation"},
  {tab:"Goals",label:"Goal group progress bars"},
  {tab:"Goals",label:"Open Goals on",keywords:"progress default view"},
  {tab:"Goals",label:"Focus on daily goals",keywords:"collapse long term"},
  {tab:"Shuls",label:"Mobile opening view",keywords:"map list"},
  {tab:"Shuls",label:"Prioritize results by",keywords:"nearest soonest sort"},
  {tab:"Shuls",label:"Prayer on opening",keywords:"automatic minyan"},
  {tab:"Shuls",label:"Remember search filters"},
  {tab:"Shuls",label:"Default search radius",keywords:"distance",fallback:"Finding a minyan"},
  {tab:"Shuls",label:"Default nusach filter",fallback:"Finding a minyan"},
  {tab:"Shuls",label:"Include shuls without times",fallback:"Finding a minyan"},
  {tab:"Shuls",label:"Map starting zoom"},
  {tab:"Shuls",label:"Directions preference",keywords:"walk drive travel"},
  {tab:"Shuls",label:"Driving time suggestions"},
  {tab:"Shuls",label:"Arrive early by",keywords:"buffer",fallback:"Map and getting there"},
];

interface Props {
  user: {
    id: string;
    email: string;
    displayName: string | null;
    avatarUrl: string | null;
    subscriptionStatus: string;
  };
  initialCalendarPreferences: Partial<CalendarPreferences>;
  hasGoogleAccount: boolean;
  hasPassword: boolean;
  storageScope: string;
  initialTab?: string;
  isAdmin?: boolean;
}

export function SettingsClient({
  user,
  initialCalendarPreferences,
  hasGoogleAccount,
  hasPassword,
  storageScope,
  initialTab,
  isAdmin = false,
}: Props) {
  const [tab, setTab] = useState<Tab>(TABS.find(t=>t===initialTab)??"Account");
  const [detail,setDetail]=useState(!!TABS.find(t=>t===initialTab));
  const [query,setQuery]=useState("");
  const listScroll = useRef(0);
  const detailRef = useRef<HTMLElement>(null);
  const [target, setTarget] = useState<{label: string; fallback?: string} | null>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = terms.length ? SETTING_INDEX.filter(item => {
    const haystack = (item.label + " " + item.tab + " " + (item.keywords ?? "")).toLowerCase();
    return terms.every(word => haystack.includes(word));
  }) : [];
  function open(t: Tab, label?: string, fallback?: string) {
    if (!detail && window.innerWidth < 1024) listScroll.current = window.scrollY;
    setTab(t); setDetail(true);
    setTarget(label ? { label, fallback } : null);
    window.scrollTo({top: 0});
  }
  function backToSettings() {
    setTarget(null); setDetail(false);
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({top: listScroll.current})));
  }
  useEffect(() => {
    if (!detail || !target) return;
    let frame = 0;
    let attempts = 0;
    const find = () => {
      const fields = Array.from(detailRef.current?.querySelectorAll<HTMLElement>("[data-setting-label]") ?? []);
      const exact = fields.find(field => field.dataset.settingLabel === target.label);
      if (!exact && attempts++ < 12) { frame = requestAnimationFrame(find); return; }
      const node = exact ?? fields.find(field => field.dataset.settingLabel === target.fallback);
      if (node) {
        node.focus({preventScroll: true});
        node.scrollIntoView({block: "start"});
      }
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [tab, detail, target]);

  const { preferences, updatePreference, saveState } = useSyncedCalendarPreferences(
    initialCalendarPreferences,
    storageScope,
  );

  const opts=(...pairs:[string,string][])=>pairs.map(([value,label])=>({value,label}));
  const choose=<K extends keyof CalendarPreferences>(key:K,label:string,options:{value:string;label:string}[],description?:string)=><SettingsChoice label={label} description={description} value={String(preferences[key])} options={options} onChange={v=>updatePreference(key,(typeof preferences[key]==="number"?Number(v):v) as CalendarPreferences[K])}/>;
  const toggle=<K extends keyof CalendarPreferences>(key:K,label:string,description?:string)=><SettingsToggle label={label} description={description} value={Boolean(preferences[key])} onChange={v=>updatePreference(key,v as CalendarPreferences[K])}/>;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      <aside className={cn("space-y-3",detail&&"hidden lg:block")}>
        {!terms.length && <button type="button" onClick={()=>open("Account")} className={cn("flex min-h-[76px] w-full items-center gap-3 rounded-xl border border-line bg-white p-3 text-left",tab==="Account"&&"lg:border-brand/40")}><Avatar name={user.displayName||user.email} imageUrl={user.avatarUrl} size="lg"/><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{user.displayName||"My account"}</span><span className="block truncate text-xs text-text-muted">{user.email}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-text-muted"/></button>}
        <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-white px-3"><Search className="h-4 w-4 shrink-0 text-text-muted"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a setting" aria-label="Search settings" className="min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm"/></label>
        {terms.length ? <section aria-label="Matching settings" className="space-y-2">
          <p role="status" className="px-1 text-xs text-text-muted">{results.length ? results.length + " matching settings" : "No matching settings. Try a different word."}</p>
          {results.length > 0 && <div className="divide-y divide-line/60 rounded-xl border border-line bg-white px-2">
            {results.map(item => <button key={item.tab+":"+item.label} type="button" onClick={()=>open(item.tab,item.label,item.fallback)} className="flex min-h-14 w-full items-center gap-3 px-2 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{item.label}</span><span className="block text-xs text-text-muted">{MENU[item.tab].title}{item.fallback ? " · More options may be conditional" : ""}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-text-muted"/>
            </button>)}
          </div>}
        </section> : <>
        {([{name:"General",tabs:["Location","Appearance"]},{name:"Jewish life",tabs:["My Judaism","Zmanim"]},{name:"Your routine",tabs:["Calendar","Planning","Goals","Shuls"]}] as {name:string;tabs:Tab[]}[]).map(group=>{const visible=group.tabs;return visible.length>0&&<div key={group.name} className="space-y-1.5"><p className="px-1 text-xs font-semibold text-text-muted">{group.name}</p><div className="divide-y divide-line/60 rounded-xl border border-line bg-white px-2">{visible.map(t=>{const item=MENU[t];const Icon=item.icon;return <button type="button" key={t} onClick={()=>open(t)} aria-current={tab===t?"page":undefined} className={cn("flex min-h-[62px] w-full items-center gap-3 rounded-lg px-2 py-2 text-left",tab===t&&"lg:bg-brand-soft")}><span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",item.tone)}><Icon className="h-5 w-5"/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.title}</span><span className="mt-0.5 block text-xs leading-snug text-text-muted">{item.description}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-text-muted"/></button>})}</div></div>})}
        <p className="px-1 text-xs font-semibold text-text-muted">Account</p>
        <div className="divide-y divide-line/60 rounded-xl border border-line bg-white px-2"><button type="button" onClick={()=>open("Security")} className={cn("flex min-h-14 w-full items-center gap-3 rounded-lg px-2 text-left",tab==="Security"&&"lg:bg-brand-soft")}><ShieldCheck className="h-5 w-5 text-text-muted"/><span className="flex-1 text-sm font-semibold">Security &amp; sign-in</span><ChevronRight className="h-4 w-4 text-text-muted"/></button>{isAdmin&&<a href="/admin" className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 text-left"><ListChecks className="h-5 w-5 text-text-muted"/><span className="flex-1 text-sm font-semibold">Admin checklist</span><ChevronRight className="h-4 w-4 text-text-muted"/></a>}<button type="button" onClick={()=>signOut({callbackUrl:"/auth/sign-in"})} className="flex min-h-14 w-full items-center gap-3 px-2 text-left text-sm font-medium"><LogOut className="h-5 w-5 text-text-muted"/>Sign out</button></div>
        </>}
        <p className="flex min-h-11 items-center justify-center gap-1 text-xs text-text-muted">Beseder · Beta · <a href="/privacy" className="inline-flex min-h-11 items-center font-semibold text-brand">Privacy</a></p>
      </aside>
      <main ref={detailRef} className={cn("min-w-0 space-y-4",!detail&&"hidden lg:block")}>
        <button type="button" onClick={backToSettings} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-brand lg:hidden"><ChevronLeft className="h-5 w-5"/> Settings</button>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold tracking-tight">{MENU[tab].title}</h2><SaveStateLabel saveState={saveState}/></div>
      {tab === "Appearance" && <><MenuTabsEditor userId={user.id} /><AppearanceEditor /></>}
      {tab === "Account" && <AccountTab user={user} storageScope={storageScope} />}
      {tab==="Location"&&<><SettingsGroup title="Calendar location" description="Used for calendar dates and zmanim. Shuls uses current GPS when available, or its own search location."><div data-setting-label="Planning location" tabIndex={-1} className="min-w-0 scroll-mt-24 py-3"><CalendarLocationField label="Planning location" value={{locationKey:preferences.locationKey,customLocation:preferences.customLocation}} onChange={next=>{updatePreference("customLocation",next.customLocation);updatePreference("locationKey",next.locationKey);}} variant="comfortable" searchableCities/><p className="mt-2 text-xs text-text-muted">Your location syncs to your account, including GPS and ZIP code locations.</p></div></SettingsGroup><SettingsGroup title="Time display">{choose("timeFormat","Clock format",opts(["12h","12-hour"],["24h","24-hour"]))}</SettingsGroup></>}
      {tab==="My Judaism"&&<MyJudaismEditor preferences={preferences} onPreferenceChange={updatePreference}/>}
      {tab==="Zmanim"&&<MyJudaismEditor section="zmanim" preferences={preferences} onPreferenceChange={updatePreference}/>}
      {tab==="Calendar"&&<><SettingsGroup title="Calendar layout">{choose("defaultView","Open calendar on",opts(["day","Day"],["week","Week"],["month","Month"]))}{choose("weekStartsOn","First day of the week",opts(["0","Sunday"],["1","Monday"]))}{toggle("showOutsideMonthDays","Show adjacent month dates","Display days from the previous and next months in Month view.")}</SettingsGroup><SettingsGroup title="Jewish calendar overlays">{toggle("showHebrewDates","Hebrew dates")}{toggle("showParsha","Weekly parsha")}{toggle("showRoshChodesh","Rosh Chodesh")}{toggle("showModernHolidays","Modern Jewish holidays","Yom HaAtzma’ut, Yom HaShoah and Yom Yerushalayim.")}</SettingsGroup><GoogleCalendarSettings/></>}
      {tab==="Planning"&&<SettingsGroup title="Scheduling defaults">{choose("timelineSnapMins","Time grid interval",opts(...[5,15,30,60].map(n=>[String(n),n+" min"] as [string,string])),"How precisely tasks snap to the schedule.")}{choose("timelineDefaultDurationMins","New task duration",opts(...[15,30,45,60,90,120].map(n=>[String(n),n+" min"] as [string,string])))}{choose("missedBehavior","Missed tasks",opts(["punish","Show missed"],["forgive","Hide missed"]),"Display only · saved on this device.")}</SettingsGroup>}
      {tab==="Goals"&&<SettingsGroup title="Seasonal goal dates">{toggle("showHebrewDatesOnGoals","Show Hebrew date ranges")}{preferences.showHebrewDatesOnGoals&&<>{choose("hebrewDateFormat","Date display",opts(["english","English"],["hebrew","Hebrew"],["both","Both"]))}{toggle("hebrewDateIncludeYear","Include Hebrew year")}</>}</SettingsGroup>}
      {tab === "Security" && (
        <SecurityTab userEmail={user.email} hasGoogleAccount={hasGoogleAccount} hasPassword={hasPassword} />
      )}
      {(tab==="Calendar"||tab==="Zmanim"||tab==="Planning"||tab==="Goals"||tab==="Shuls")&&<DevicePreferencesEditor key={tab} scope={storageScope} section={tab}/>}
      </main>
    </div>
  );
}

// ─── Account Tab (merged Profile + Account) ───────────────────────────────────
function AccountTab({ user, storageScope }: { user: Props["user"]; storageScope: string }) {
  const { update } = useSession();
  const [name, setName] = useState(user.displayName ?? "");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function saveProfile() {
    setSaving(true);
    setProfileError(null);
    setSuccess(false);
    const result = await updateProfile(name);
    if (result.error) {
      setProfileError(result.error);
    } else {
      setSuccess(true);
      await update({ displayName: name });
    }
    setSaving(false);
  }

  const [deleteError, setDeleteError] = useState<string | null>(null);
  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteAccount().catch(() => ({ error: "Your account wasn’t deleted. Check your connection and try again." }));
    if (result.error) {
      setDeleteError(result.error);
      setDeleting(false);
      return;
    }
    clearScopedPlannerStorage(storageScope);
    await signOut({ callbackUrl: "/auth/sign-in" });
  }

  return (
    <div className="max-w-2xl space-y-3">
      {/* Profile */}
      <Card className="rounded-xl border-line bg-white p-4 shadow-none">
        <h3 data-setting-label="Profile" tabIndex={-1} className="scroll-mt-24 mb-4 text-sm font-semibold text-text">Profile</h3>
        <div className="space-y-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={name || user.email} imageUrl={user.avatarUrl} size="lg" />
            <div>
              <p className="break-all text-sm font-medium text-text">{name || user.email}</p>
              <p className="text-xs text-text-subtle">
                {user.avatarUrl ? "Profile photo from Google" : "Avatar uses your initials"}
              </p>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Display name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text">Email</label>
            <input value={user.email} readOnly className={cn(inputClass, "cursor-default opacity-60")} />
            <p className="mt-1 text-xs text-text-subtle">Email cannot be changed here.</p>
          </div>
          {profileError && <p className="text-sm text-red-600">{profileError}</p>}
          {success && <p className="text-sm text-success">Profile updated.</p>}
          <Button onClick={saveProfile} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Card>

      {/* Subscription */}
      <Card className="rounded-xl border-line bg-white p-4 shadow-none">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text">Current plan</p>
            <p className="text-xs text-text-subtle">Your subscription status</p>
          </div>
          <Badge tone={user.subscriptionStatus === "pro" ? "brand" : "neutral"}>
            {user.subscriptionStatus === "pro" ? "Pro" : "Free"}
          </Badge>
        </div>
        {user.subscriptionStatus === "free" && (
          <p className="mt-3 text-xs text-text-muted">Pro is not available during this beta.</p>
        )}
      </Card>

      {/* Danger zone */}
      <div className="rounded-xl border border-red-200 bg-white p-4">
        <h3 data-setting-label="Danger zone" tabIndex={-1} className="scroll-mt-24 mb-1 text-sm font-semibold text-red-700">Danger zone</h3>
        <p className="mb-4 text-xs text-text-subtle">
          This deletes your account, goals, history and plans for good. It can&apos;t be undone. Our backups keep a copy for up to a year, and then it&apos;s gone from there too.
        </p>
        {!confirming ? (
          <Button
            variant="secondary"
            size="sm"
            className="border-red-200 text-red-600 hover:bg-red-50"
            onClick={() => setConfirming(true)}
          >
            Delete my account
          </Button>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium text-red-700">Are you absolutely sure?</p>
            {deleteError && <p role="alert" className="text-sm text-red-700">{deleteError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
              <Button
                size="sm"
                className="bg-red-600 hover:bg-red-700"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Yes, delete everything"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Security Tab ─────────────────────────────────────────────────────────────
function SecurityTab({
  userEmail,
  hasGoogleAccount,
  hasPassword,
}: {
  userEmail: string;
  hasGoogleAccount: boolean;
  hasPassword: boolean;
}) {
  const { update } = useSession();
  const [passwordEnabled, setPasswordEnabled] = useState(hasPassword);
  const [current, setCurrent] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (newPw !== confirm) { setError("Passwords don't match."); return; }
    setSaving(true);
    setError(null);
    setSuccess(null);
    const result = await changePassword(passwordEnabled ? current : "", newPw);
    if (result.error) {
      setError(result.error);
    } else {
      // Other devices are now signed out; keep this one signed in.
      if (result.keepSignedIn) await update({ passwordVersionProof: result.keepSignedIn });
      setPasswordEnabled(true);
      setSuccess(passwordEnabled ? "Password updated." : "Password created. You can now sign in with your email and password too.");
      setCurrent(""); setNewPw(""); setConfirm("");
    }
    setSaving(false);
  }

  const passwordStatusLabel = passwordEnabled ? "Added" : "Not added";
  const passwordIntro = hasGoogleAccount
    ? passwordEnabled
      ? "You can sign in with either Google or email/password."
      : "You currently sign in with Google. Add a password if you want email/password as a backup."
    : passwordEnabled
      ? "You currently sign in with email/password."
      : "Set a password to enable email/password sign-in.";

  return (
    <div className="max-w-2xl space-y-3">
      <div>
        <h3 data-setting-label="Sign-in methods" tabIndex={-1} className="scroll-mt-24 mb-1 text-sm font-semibold text-text">Sign-in methods</h3>
        <p className="mb-3 text-xs text-text-subtle">These are the ways you can access this account.</p>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 px-3 py-3">
            <div className="flex items-center gap-3">
              <GoogleIcon />
              <div>
                <p className="text-sm font-medium text-text">Google</p>
                <p className="text-xs text-text-subtle">One-click sign-in with your Google account</p>
              </div>
            </div>
            {hasGoogleAccount
              ? <Badge tone="success">Connected</Badge>
              : <Badge tone="neutral">Not connected</Badge>}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-line/60 px-3 py-3">
            <div>
              <p className="text-sm font-medium text-text">Email + password</p>
              <p className="break-all text-xs text-text-subtle">{userEmail}</p>
            </div>
            <Badge tone={passwordEnabled ? "success" : "neutral"}>{passwordStatusLabel}</Badge>
          </div>
        </div>
      </div>

      <div>
        <h3 data-setting-label="Password" tabIndex={-1} className="scroll-mt-24 mb-3 text-sm font-semibold text-text">Password</h3>
        <p className="mb-3 rounded-xl bg-brand-soft px-4 py-2.5 text-sm text-brand">
          {passwordIntro}
        </p>
        <p className="mb-3 text-xs text-text-subtle">
          This password is for <span className="font-medium text-text">{userEmail}</span>.
          {hasGoogleAccount ? " It adds email/password as another sign-in option." : ""}
        </p>
        <div className="space-y-3">
          {passwordEnabled && (
            <input
              type={show ? "text" : "password"}
              placeholder="Current password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={inputClass}
            />
          )}
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              placeholder={passwordEnabled ? "New password" : "Create a password"}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className={cn(inputClass, "pr-11")}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <input
            type={show ? "text" : "password"}
            placeholder={passwordEnabled ? "Confirm new password" : "Confirm password"}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        {success && <p className="mt-2 text-sm text-success">{success}</p>}
        <Button className="mt-3" onClick={save} disabled={saving || !newPw}>
          {saving ? "Saving…" : passwordEnabled ? "Change password" : "Create password"}
        </Button>
      </div>
    </div>
  );
}

// ─── Shared ───────────────────────────────────────────────────────────────────
function SaveStateLabel({ saveState }: { saveState?: "idle" | "saving" | "saved" | "error" }) {
  if (saveState === "saving") return <span className="text-[11px] text-text-subtle">Saving…</span>;
  if (saveState === "saved") return <span className="text-[11px] text-success">Saved to account</span>;
  if (saveState === "error") return <span className="text-[11px] text-red-500">Couldn&apos;t save</span>;
  return null;
}

const inputClass = cn(
  "min-h-11 w-full min-w-0 rounded-lg border px-3 text-base md:text-sm text-text placeholder:text-text-subtle",
  "bg-surface outline-none transition-colors",
  "focus:border-brand focus:ring-2 focus:ring-brand/20 border-line/80",
);

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
