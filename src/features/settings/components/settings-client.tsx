"use client";

import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Eye, EyeOff, ChevronRight, ChevronLeft, BookOpen, CalendarDays, Target, MapPin, ShieldCheck, UserRound, LogOut, Search, ListChecks, Globe, Sunset, Palette } from "lucide-react";
import { AppearanceSettings, useThemeName } from "./appearance-editor";
import { MenuTabsEditor } from "./menu-tabs-editor";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DevicePreferencesEditor } from "@/features/settings/components/device-preferences-editor";
import { PageBar } from "@/components/ui/page-bar";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { GoogleCalendarSettings } from "@/features/google-calendar/components/google-calendar-settings";
import { updateProfile, changePassword, deleteAccount } from "@/features/settings/actions/settings-actions";
import {SettingsChoice,SettingsToggle,SettingsGroup,SettingsLink} from "@/features/settings/components/settings-fields";
import { CalendarLocationField } from "@/features/settings/components/calendar-location-field";
import { MyJudaismEditor, nusachOptions } from "@/features/settings/components/my-judaism-editor";

import { useSyncedCalendarPreferences } from "@/features/settings/hooks/use-synced-calendar-preferences";
import { cn } from "@/lib/cn";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { clearScopedPlannerStorage } from "@/lib/user-scoped-browser-storage";

const TABS = ["Account","Appearance","Location","My Judaism","Zmanim","Calendar","Planning","Goals","Shuls","Security"] as const;
const MENU={Appearance:{title:"Appearance",icon:Palette},Account:{title:"Your account",icon:UserRound},Location:{title:"Location & time",icon:Globe},"My Judaism":{title:"Minhag & tradition",icon:BookOpen},Zmanim:{title:"Zmanim & Shabbos",icon:Sunset},Calendar:{title:"Calendar",icon:CalendarDays},Planning:{title:"Daily planning",icon:ListChecks},Goals:{title:"Progress & motivation",icon:Target},Shuls:{title:"Finding a minyan",icon:MapPin},Security:{title:"Security & sign-in",icon:ShieldCheck}};
const GROUPS: { name: string; tabs: Tab[] }[] = [{name:"General",tabs:["Location","Appearance"]},{name:"Jewish life",tabs:["My Judaism","Zmanim"]},{name:"Your routine",tabs:["Calendar","Planning","Goals","Shuls"]}];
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
  const themeName=useThemeName();
  // What is chosen now, so the list answers a question before anything is opened.
  const now:Partial<Record<Tab,string>>={Location:resolveLocation(preferences)?.getName()??undefined,Appearance:themeName,"My Judaism":nusachOptions.find(o=>o.value===preferences.nusach)?.label};
  return (
    <>
    <PageBar className="-mx-4 mb-1 px-4 md:mx-0 md:mb-3 md:px-0">
      <div className="flex min-h-14 items-center gap-1">
        {detail&&<button type="button" onClick={backToSettings} aria-label="Back to Settings" className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"><ChevronLeft className="h-6 w-6"/></button>}
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight text-text md:text-2xl"><span className={cn(detail&&"hidden lg:inline")}>Settings</span>{detail&&<span className="lg:hidden">{MENU[tab].title}</span>}</h1>
        <SaveStateLabel saveState={saveState}/>
      </div>
    </PageBar>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
      <aside className={cn("space-y-3",detail&&"hidden lg:block")}>
        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand"><Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a setting" aria-label="Search settings" className="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-text-muted md:text-sm"/></label>
        {terms.length ? <section aria-label="Matching settings" className="space-y-2">
          <p role="status" className="px-1 text-xs text-text-muted">{results.length ? results.length + " matching settings" : "No matching settings. Try a different word."}</p>
          {results.length > 0 && <div className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4 py-1">
            {results.map(item => <SettingsLink key={item.tab+":"+item.label} label={item.label} value={MENU[item.tab].title} onClick={()=>open(item.tab,item.label,item.fallback)}/>)}
          </div>}
        </section> : <>
        <button type="button" onClick={()=>open("Account")} aria-current={tab==="Account"?"page":undefined} className={cn("flex min-h-16 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",tab==="Account"&&"lg:border-brand/40")}><Avatar name={user.displayName||user.email} imageUrl={user.avatarUrl}/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-text">{user.displayName||"My account"}</span><span className="block truncate text-xs text-text-muted">{user.email}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true"/></button>
        {GROUPS.map(group=><section key={group.name} aria-label={group.name} className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">{group.tabs.map(t=><SettingsLink key={t} label={MENU[t].title} value={now[t]} icon={MENU[t].icon} active={tab===t} onClick={()=>open(t)}/>)}</section>)}
        <section aria-label="Account" className="divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4">
          <SettingsLink label={MENU.Security.title} icon={ShieldCheck} active={tab==="Security"} onClick={()=>open("Security")}/>
          {isAdmin&&<SettingsLink label="Admin checklist" icon={ListChecks} href="/admin"/>}
          <button type="button" onClick={()=>signOut({callbackUrl:"/auth/sign-in"})} className="flex min-h-12 w-full items-center gap-3 text-left text-sm font-medium text-text"><LogOut className="h-5 w-5 text-text-muted" aria-hidden="true"/>Sign out</button>
        </section>
        </>}
        <p className="flex min-h-11 items-center justify-center gap-1 text-xs text-text-muted">Beseder · Beta · <a href="/privacy" className="inline-flex min-h-11 items-center font-semibold text-brand">Privacy</a></p>
      </aside>
      <main ref={detailRef} className={cn("min-w-0 max-w-2xl space-y-4",!detail&&"hidden lg:block")}>
        <h2 className="hidden text-xl font-semibold tracking-tight text-text lg:block">{MENU[tab].title}</h2>
      {tab === "Appearance" && <><AppearanceSettings/><MenuTabsEditor userId={user.id} /></>}
      {tab === "Account" && <AccountTab user={user} storageScope={storageScope} />}
      {tab==="Location"&&<><SettingsGroup title="Calendar location" description="For dates and zmanim, on every device you sign in to. Shuls has its own search location."><div data-setting-label="Planning location" tabIndex={-1} className="min-w-0 scroll-mt-24 py-3"><CalendarLocationField label="Planning location" value={{locationKey:preferences.locationKey,customLocation:preferences.customLocation}} onChange={next=>{updatePreference("customLocation",next.customLocation);updatePreference("locationKey",next.locationKey);}} variant="comfortable" searchableCities/></div></SettingsGroup><SettingsGroup title="Time display">{choose("timeFormat","Clock format",opts(["12h","12-hour"],["24h","24-hour"]))}</SettingsGroup></>}
      {tab==="My Judaism"&&<MyJudaismEditor preferences={preferences} onPreferenceChange={updatePreference}/>}
      {tab==="Zmanim"&&<MyJudaismEditor section="zmanim" preferences={preferences} onPreferenceChange={updatePreference}/>}
      {tab==="Calendar"&&<><SettingsGroup title="Calendar layout">{choose("defaultView","Open calendar on",opts(["day","Day"],["week","Week"],["month","Month"]))}{choose("weekStartsOn","First day of the week",opts(["0","Sunday"],["1","Monday"]))}{toggle("showOutsideMonthDays","Show adjacent month dates")}</SettingsGroup><SettingsGroup title="Jewish calendar overlays">{toggle("showHebrewDates","Hebrew dates")}{toggle("showParsha","Weekly parsha")}{toggle("showRoshChodesh","Rosh Chodesh")}{toggle("showModernHolidays","Modern Jewish holidays","Such as Yom HaAtzma’ut.")}</SettingsGroup><GoogleCalendarSettings/></>}
      {tab==="Planning"&&<SettingsGroup title="Scheduling defaults">{choose("timelineSnapMins","Time grid interval",opts(...[5,15,30,60].map(n=>[String(n),n+" min"] as [string,string])),"What tasks snap to.")}{choose("timelineDefaultDurationMins","New task duration",opts(...[15,30,45,60,90,120].map(n=>[String(n),n+" min"] as [string,string])))}{choose("missedBehavior","Missed tasks",opts(["punish","Show missed"],["forgive","Hide missed"]))}</SettingsGroup>}
      {tab==="Goals"&&<SettingsGroup title="Seasonal goal dates">{toggle("showHebrewDatesOnGoals","Show Hebrew date ranges")}{preferences.showHebrewDatesOnGoals&&<>{choose("hebrewDateFormat","Date display",opts(["english","English"],["hebrew","Hebrew"],["both","Both"]))}{toggle("hebrewDateIncludeYear","Include Hebrew year")}</>}</SettingsGroup>}
      {tab === "Security" && (
        <SecurityTab userEmail={user.email} hasGoogleAccount={hasGoogleAccount} hasPassword={hasPassword} />
      )}
      {(tab==="Calendar"||tab==="Zmanim"||tab==="Planning"||tab==="Goals"||tab==="Shuls")&&<DevicePreferencesEditor key={tab} scope={storageScope} section={tab}/>}
      </main>
    </div>
    </>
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
    <>
      <SettingsGroup title="Profile">
        <div className="space-y-3 py-3">
          <label className="block text-sm font-medium text-text">Display name
            <input value={name} onChange={(e) => setName(e.target.value)} className={cn(inputClass, "mt-1.5")} placeholder="Your name" />
          </label>
          {profileError && <p role="alert" className="text-sm text-destructive">{profileError}</p>}
          {success && <p role="status" className="text-sm text-success">Profile updated.</p>}
          {name !== (user.displayName ?? "") && !success && <Button onClick={saveProfile} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>}
        </div>
        <Fact label="Email">{user.email}</Fact>
        <Fact label="Plan">{user.subscriptionStatus === "pro" ? "Pro" : "Free during beta"}</Fact>
      </SettingsGroup>
      <SettingsGroup title="Danger zone" description="This deletes your account, goals, history and plans for good. It can’t be undone. Our backups keep a copy for up to a year, and then it’s gone from there too.">
        <div className="py-2">
          {!confirming ? (
            <button type="button" className="min-h-11 text-sm font-semibold text-destructive" onClick={() => setConfirming(true)}>Delete my account</button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-medium text-destructive">Are you absolutely sure?</p>
              {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
                <Button size="sm" className="bg-destructive text-onDestructive hover:bg-destructive/90" onClick={handleDelete} disabled={deleting}>{deleting ? "Deleting…" : "Yes, delete everything"}</Button>
              </div>
            </div>
          )}
        </div>
      </SettingsGroup>
    </>
  );
}
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex min-h-12 items-center justify-between gap-3 text-sm"><span className="font-medium text-text">{label}</span><span className="min-w-0 break-all text-right text-text-muted">{children}</span></div>;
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

  return (
    <>
      <SettingsGroup title="Sign-in methods">
        <div className="flex min-h-12 items-center gap-3 text-sm font-medium text-text"><GoogleIcon /><span className="flex-1">Google</span><Badge tone={hasGoogleAccount ? "success" : "neutral"}>{hasGoogleAccount ? "Connected" : "Not connected"}</Badge></div>
        <div className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium text-text">Email and password<Badge tone={passwordEnabled ? "success" : "neutral"}>{passwordEnabled ? "Added" : "Not added"}</Badge></div>
      </SettingsGroup>
      <SettingsGroup title="Password" description={`For ${userEmail}.${!passwordEnabled && hasGoogleAccount ? " It’s a second way in, besides Google." : ""}`}>
      <div className="py-3">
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
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        {success && <p className="mt-2 text-sm text-success">{success}</p>}
        <Button className="mt-3" onClick={save} disabled={saving || !newPw}>
          {saving ? "Saving…" : passwordEnabled ? "Change password" : "Create password"}
        </Button>
      </div>
      </SettingsGroup>
    </>
  );
}

// ─── Shared ───────────────────────────────────────────────────────────────────
function SaveStateLabel({ saveState }: { saveState?: "idle" | "saving" | "saved" | "error" }) {
  if (saveState === "saving") return <span className="text-[11px] text-text-subtle">Saving…</span>;
  if (saveState === "saved") return <span className="text-[11px] text-success">Saved to account</span>;
  if (saveState === "error") return <span className="text-[11px] text-destructive">Couldn&apos;t save</span>;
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
