"use client";
import { useId, type ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SegmentedTabs } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";

// One setting is one line: what it is on the left, the control on the right. Say more only when the name isn't enough.
const row = "flex min-h-12 scroll-mt-24 items-center justify-between gap-3 py-1";

function Words({ label, description, id }: { label: string; description?: string; id?: string }) {
  return <div className="min-w-0 flex-1"><p id={id} className="text-sm font-medium text-text">{label}</p>{description && <p className="mt-0.5 text-xs leading-snug text-text-muted">{description}</p>}</div>;
}
export function SettingsGroup({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section data-setting-label={title} tabIndex={-1} className="min-w-0 scroll-mt-24">
      <h3 className="mb-1.5 px-1 text-xs font-semibold text-text-muted">{title}</h3>
      <div className="min-w-0 divide-y divide-line/60 rounded-2xl border border-line bg-surface px-4 py-1">{children}</div>
      {description && <p className="mt-1.5 px-1 text-xs leading-snug text-text-muted">{description}</p>}
    </section>
  );
}
export function SettingsToggle({ label, description, value, onChange }: { label: string; description?: string; value: boolean; onChange: (v: boolean) => void }) {
  return <div data-setting-label={label} tabIndex={-1} className={row}><Words label={label} description={description} /><Switch aria-label={label} className="shrink-0" checked={value} onCheckedChange={onChange} /></div>;
}
/** Two or three short answers show side by side. Anything longer is a list that opens. */
export function SettingsChoice({ label, description, value, options, onChange }: { label: string; description?: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const id = useId();
  const short = options.length <= 3 && options.map(o => o.label).join("").length <= 14;
  return (
    <div data-setting-label={label} tabIndex={-1} className={row}>
      <Words label={label} description={description} id={id} />
      {short
        ? <div role="group" aria-labelledby={id} className="shrink-0"><SegmentedTabs size="sm" className="flex-nowrap p-0.5 [&>button]:px-3" value={value} onValueChange={onChange} options={options} /></div>
        : <Select aria-label={label} wrapperClassName="-mr-3 max-w-[56%] shrink-0" className="truncate border-transparent bg-transparent pl-2 pr-7 text-right text-sm text-brand" value={value} onChange={e => onChange(e.target.value)}>
            {!options.some(o => o.value === value) && <option value={value} disabled>Choose</option>}
            {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>}
    </div>
  );
}
/** Opens something: another page of settings, or a sheet. */
export function SettingsLink({ label, value, icon: Icon, active, href, onClick, children }: { label: string; value?: string; icon?: LucideIcon; active?: boolean; href?: string; onClick?: () => void; children?: ReactNode }) {
  const inside = <>{Icon && <Icon className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />}{children}<span className="shrink-0 text-sm font-medium text-text">{label}</span><span className="min-w-0 flex-1 truncate text-right text-sm text-text-muted">{value}</span><ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" /></>;
  const look = cn("-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", active && "lg:bg-brand-soft");
  return href ? <a href={href} className={look}>{inside}</a> : <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} className={look}>{inside}</button>;
}
