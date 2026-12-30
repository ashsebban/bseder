"use client";

import { useState, useMemo } from "react";
import { Check, ChevronLeft, ChevronRight, Pencil, Search, X, BookOpen, Sun, CalendarDays, HeartHandshake, Target, Layers, Plus, Sunrise, Flame, Moon } from "lucide-react";
import { DailyLearningList } from "./daily-learning";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  PREBUILT_GOALS,
  PREBUILT_CATEGORY_ORDER,
  BUNDLES,
  PREBUILT_GOAL_BY_ID,
  type PrebuiltGoalDef,
  type Bundle,
  type PackAddContext,
} from "@/features/goals/lib/prebuilt-goals";
import { isBundleOfferedTo, isOfferedTo, orderCategoriesFor, orderGoalsFor } from "@/features/goals/lib/goal-audience";
import type { Goal } from "@/features/goals/types/goal";
import type { CalendarPreferences, Gender } from "@/features/settings/types/calendar-preferences";

interface AddGoalsModalProps {
  open: boolean;
  onClose: () => void;
  goals: Goal[];
  gender: Gender;
  today: Date;
  onAddGoal: (goal: Goal) => void;
  onRemoveGoal: (goalId: string) => void;
  onEdit: (goal: Goal) => void;
  updatePreference: <K extends keyof CalendarPreferences>(key: K, value: CalendarPreferences[K]) => void;
  setGoals: (goals: Goal[]) => void;
  allowEditActiveGoals?: boolean;
  browseOnly?: boolean;
  onDone?: () => void;
  title?: string;
  description?: string;
  individualTabLabel?: string;
  searchPlaceholder?: string;
}

type Tab = "individual" | "bundles";

export function AddGoalsModal({
  open,
  onClose,
  goals,
  gender,
  today,
  onAddGoal,
  onRemoveGoal,
  onEdit,
  updatePreference,
  setGoals,
  allowEditActiveGoals = true,
  browseOnly = false,
  onDone,
  title = "Browse Goals",
  description = "Add prebuilt Jewish goals to your practice",
  individualTabLabel = "Goals",
  searchPlaceholder = "Search goals...",
}: AddGoalsModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("individual");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedBundle, setSelectedBundle] = useState<Bundle | null>(null);
  const [search, setSearch] = useState("");

  function isActive(id: string): boolean {
    return goals.some((g) => g.id === id);
  }

  function findGoal(id: string): Goal | undefined {
    return goals.find((g) => g.id === id);
  }

  function getCtx(): PackAddContext {
    return { goals, setGoals, updatePreference, today };
  }

  function handleAdd(def: PrebuiltGoalDef) {
    if (def.buildGoal) onAddGoal(def.buildGoal(today));
    else if (def.addAction) def.addAction(getCtx());
  }

  function handleRemove(def: PrebuiltGoalDef) {
    if (def.removeAction) def.removeAction(getCtx());
    else onRemoveGoal(def.id);
  }

  function handleAddBundle(bundle: Bundle) {
    for (const id of bundle.goalIds) {
      if (isActive(id)) continue;
      const def = PREBUILT_GOAL_BY_ID.get(id);
      if (def) handleAdd(def);
    }
  }

  function handleClose() {
    setSelectedBundle(null);
    setSearch("");
    onClose();
  }

  const filteredGoals = useMemo(() => {
    let result = orderGoalsFor(PREBUILT_GOALS, gender).filter((g) =>
      isOfferedTo(g.id, gender) && (selectedCategory === "All" || g.category === selectedCategory));
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q),
      );
    }
    return browseOnly ? [...result].sort((a,b)=>Number(goals.some(g=>g.id===a.id))-Number(goals.some(g=>g.id===b.id))) : result;
  }, [selectedCategory, search, browseOnly, goals, gender]);

  function isBundleActive(bundle: Bundle): boolean {
    return bundle.goalIds.every((id) => isActive(id));
  }

  function bundleActiveCount(bundle: Bundle): number {
    return bundle.goalIds.filter((id) => isActive(id)).length;
  }

  // Footer for bundle detail
  const bundleDefs = selectedBundle
    ? selectedBundle.goalIds
        .map((id) => PREBUILT_GOAL_BY_ID.get(id))
        .filter((d): d is PrebuiltGoalDef => d !== undefined)
    : [];
  const allBundleActive = bundleDefs.length > 0 && bundleDefs.every((d) => isActive(d.id));
  const remainingDefs = bundleDefs.filter((d) => !isActive(d.id));

  const doneFooter = onDone ? (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm font-semibold text-text-muted">
        {goals.length === 1 ? "1 selected" : `${goals.length} selected`}
      </p>
      <Button variant="primary" size="sm" onClick={onDone}>
        Done
      </Button>
    </div>
  ) : null;

  const bundleFooter = selectedBundle ? (
    allBundleActive ? (
      <p className="text-center text-sm font-semibold text-success">
        All goals in this bundle are active ✓
      </p>
    ) : (
      <Button
        variant="primary"
        className="w-full"
        onClick={() => handleAddBundle(selectedBundle)}
      >
        Add {remainingDefs.length} Remaining Goal
        {remainingDefs.length !== 1 ? "s" : ""}
      </Button>
    )
  ) : undefined;

  const footer = selectedBundle && doneFooter ? (
    <div className="space-y-3">
      {bundleFooter}
      {doneFooter}
    </div>
  ) : selectedBundle ? bundleFooter : doneFooter;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={selectedBundle ? selectedBundle.name : title}
      description={
        selectedBundle
          ? undefined
          : description
      }
      panelClassName={browseOnly?"max-w-3xl w-full rounded-2xl":"max-w-2xl w-full"}
      bodyClassName="overflow-hidden p-0 flex flex-col"
      footer={footer}
    >
      {selectedBundle ? (
        /* ── Bundle detail ─────────────────────────────────────────────── */
        <>
          {/* Back nav + tagline */}
          <div className="shrink-0 border-b border-line/40 px-6 py-3">
            <button
              type="button"
              onClick={() => setSelectedBundle(null)}
              className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-text-muted transition hover:text-text"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {browseOnly?"All routines":"All Bundles"}
            </button>
            <p className="mt-1.5 text-sm text-text-muted leading-snug">
              {selectedBundle.tagline}
            </p>
          </div>

          {/* Goal list */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            <div className="flex flex-col gap-2.5">
              {bundleDefs.map((def) => (
                <GoalCard
                  key={def.id}
                  def={def}
                  activeGoal={findGoal(def.id)}
                  onAdd={handleAdd}
                  onRemove={handleRemove}
                  onEdit={onEdit}
                  allowEdit={allowEditActiveGoals}
                  browseOnly={browseOnly}
                />
              ))}
            </div>
          </div>
        </>
      ) : (
        /* ── Main view ─────────────────────────────────────────────────── */
        <>
          {/* Underline tab bar */}
          <div className="flex shrink-0 border-b border-line/50">
            {(["individual", "bundles"] as Tab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "-mb-px flex-1 border-b-2 py-3 text-sm font-semibold transition-colors",
                  activeTab === tab
                    ? "border-brand text-brand"
                    : "border-transparent text-text-muted hover:text-text",
                )}
              >
                {tab === "individual" ? individualTabLabel : browseOnly?"Routines":"Bundles"}
              </button>
            ))}
          </div>

          {/* Tab content — scrollable */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {activeTab === "individual" ? (
              <IndividualGoalsTab today={today}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                search={search}
                onSearch={setSearch}
                filteredGoals={filteredGoals}
                findGoal={findGoal}
                onAdd={handleAdd}
                onRemove={handleRemove}
                onEdit={onEdit}
                allowEdit={allowEditActiveGoals}
                  browseOnly={browseOnly}
                searchPlaceholder={searchPlaceholder}
                gender={gender}
              />
            ) : (
              <BundlesTab
                bundles={BUNDLES.filter((b) => isBundleOfferedTo(b, gender))}
                isBundleActive={isBundleActive}
                bundleActiveCount={bundleActiveCount}
                onSelectBundle={setSelectedBundle}
                onAddBundle={browseOnly?setSelectedBundle:handleAddBundle}
                browseOnly={browseOnly}
              />
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

// ─── Individual Goals tab ─────────────────────────────────────────────────────

function IndividualGoalsTab({
  today,
  selectedCategory,
  onSelectCategory,
  search,
  onSearch,
  filteredGoals,
  findGoal,
  onAdd,
  onRemove,
  onEdit,
  allowEdit,
  browseOnly,
  searchPlaceholder,
  gender,
}: {
  today: Date;
  gender: Gender;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  search: string;
  onSearch: (q: string) => void;
  filteredGoals: PrebuiltGoalDef[];
  findGoal: (id: string) => Goal | undefined;
  onAdd: (def: PrebuiltGoalDef) => void;
  onRemove: (def: PrebuiltGoalDef) => void;
  onEdit: (goal: Goal) => void;
  allowEdit: boolean;
  browseOnly: boolean;
  searchPlaceholder: string;
}) {
  const learning = selectedCategory === "Learning" && browseOnly;
  const other = learning ? filteredGoals.filter(g => !g.buildGoal?.(today).programKey) : filteredGoals;
  return (
    <div className="flex flex-col gap-2 px-3 py-3 md:px-5">
      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
        <input
          type="search"
          aria-label="Search goals"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full rounded-lg border border-line bg-surfaceMuted/50 min-h-11 py-2 pl-9 pr-3 text-base md:text-sm text-text placeholder:text-text-subtle transition focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/10"
        />
      </div>

      {/* Category pills — horizontal scroll, no wrap */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
        {["All", ...orderCategoriesFor(PREBUILT_CATEGORY_ORDER, gender)].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={cn(
              "min-h-11 shrink-0 rounded-lg px-3 text-xs font-semibold transition",
              cat === selectedCategory
                ? "bg-brand-soft text-brand"
                : "bg-surfaceMuted text-text-muted hover:bg-surfaceMuted/80 hover:text-text",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {learning && <DailyLearningList today={today} goals={filteredGoals} added={id => !!findGoal(id)} add={onAdd} />}
      {other.length > 0 ? (
        <div className={browseOnly?"divide-y divide-line/60 rounded-2xl border border-line bg-surface px-2":"flex flex-col gap-2"}>
          {other.map((def) => (
            <GoalCard
              key={def.id}
              def={def}
              activeGoal={findGoal(def.id)}
              onAdd={onAdd}
              onRemove={onRemove}
              onEdit={onEdit}
              allowEdit={allowEdit}
              browseOnly={browseOnly}
              showCategory={selectedCategory === "All" && !search.trim()}
            />
          ))}
        </div>
      ) : filteredGoals.length ? null : (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-text-muted">No goals match your search</p>
          <button
            type="button"
            onClick={() => { onSearch(""); onSelectCategory("All"); }}
            className="mt-2 text-xs font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Bundles tab ──────────────────────────────────────────────────────────────

function BundlesTab({
  bundles,
  isBundleActive,
  bundleActiveCount,
  onSelectBundle,
  onAddBundle,
  browseOnly=false,
}: {
  bundles: Bundle[];
  isBundleActive: (bundle: Bundle) => boolean;
  bundleActiveCount: (bundle: Bundle) => number;
  onSelectBundle: (bundle: Bundle) => void;
  onAddBundle: (bundle: Bundle) => void;
  browseOnly?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 px-3 py-3 md:px-5">
      {(browseOnly?[...bundles].sort((a,b)=>Number(isBundleActive(a))-Number(isBundleActive(b))):bundles).map((bundle) => {
        const allActive = isBundleActive(bundle);
        const name=bundle.name.toLowerCase();
        const BundleIcon=name.includes("shabbos")?Flame:name.includes("chesed")?HeartHandshake:name.includes("shema")?Moon:name.includes("tefillin")?Sunrise:name.includes("daven")?Sun:name.includes("sukkot")?CalendarDays:Layers;
        const activeCount = bundleActiveCount(bundle);
        const previewDefs = bundle.goalIds
          .slice(0, 8)
          .map((id) => PREBUILT_GOAL_BY_ID.get(id))
          .filter((d): d is PrebuiltGoalDef => d !== undefined);
        const extra = bundle.goalIds.length - 8;

        return (
          <div
            key={bundle.id}
            className="flex items-start gap-2 rounded-2xl border border-line/60 bg-surface p-3 transition hover:border-line hover:shadow-sm"
          >
            {/* Emoji icon */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <BundleIcon className="h-5 w-5"/>
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-text">{bundle.name}</p>
                {activeCount > 0 && (
                  <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-brand">
                    {activeCount}/{bundle.goalIds.length}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-text-muted">
                {bundle.tagline}
              </p>

              {/* Inline emoji preview */}
              <div className="mt-2 hidden flex-wrap items-center gap-1 md:flex">
                {previewDefs.map((def) => (
                  <span key={def.id} className="text-base leading-none" title={def.name}>
                    {def.emoji}
                  </span>
                ))}
                {extra > 0 && (
                  <span className="ml-0.5 text-[11px] font-semibold text-text-subtle">
                    +{extra}
                  </span>
                )}
              </div>
            </div>

            {/* Actions — stacked right */}
            <div className="flex shrink-0 flex-col items-end gap-2">
              {allActive ? (
                <span className="text-xs font-semibold text-success">✓ All active</span>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => onAddBundle(bundle)}
                >
                  {browseOnly?"Review":"Add all"}
                </Button>
              )}
              {(!browseOnly||allActive)&&<button
                type="button"
                onClick={() => onSelectBundle(bundle)}
                className="flex items-center gap-0.5 text-xs font-semibold text-text-muted transition hover:text-brand"
              >
                View
                <ChevronRight className="h-3.5 w-3.5" />
              </button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Goal card ────────────────────────────────────────────────────────────────

function GoalCard({
  def,
  activeGoal,
  onAdd,
  onRemove,
  onEdit,
  allowEdit = true,
  showCategory = false,
  browseOnly = false,
}: {
  def: PrebuiltGoalDef;
  activeGoal: Goal | undefined;
  onAdd: (def: PrebuiltGoalDef) => void;
  onRemove: (def: PrebuiltGoalDef) => void;
  onEdit: (goal: Goal) => void;
  allowEdit?: boolean;
  showCategory?: boolean;
  browseOnly?: boolean;
}) {
  const active = !!activeGoal;
  const categoryTone=def.category==="Learning"?"bg-secondary-soft text-secondary":def.category==="Shabbos"||def.category==="Jewish Calendar"?"bg-accent-soft text-accent":"bg-brand-soft text-brand";
   const CategoryIcon = def.category==="Tefila"?Sun:def.category==="Learning"?BookOpen:def.category==="Jewish Calendar"||def.category==="Shabbos"?CalendarDays:def.category==="Tzedakah & Chesed"?HeartHandshake:Target;
  if (browseOnly) return <div className="flex min-h-16 items-center gap-2 py-2 md:gap-3"><span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",categoryTone)}><CategoryIcon className="h-4 w-4" aria-hidden="true"/></span><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{def.name}</p>{showCategory&&<p className="text-[11px] font-medium text-text-muted">{def.category}</p>}<p className="mt-0.5 break-words text-xs leading-snug text-text-muted">{def.tagline}</p></div>{active?<span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-success"><Check className="h-4 w-4"/>Added</span>:<button type="button" onClick={()=>onAdd(def)} aria-label={"Add "+def.name} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-brand"><Plus className="h-4 w-4"/>Add</button>}</div>;

  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 transition",
        active
          ? "border-success/40 bg-success/5"
          : "border-line/60 bg-surface hover:border-line hover:shadow-sm",
      )}
    >
      {/* Emoji */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surfaceMuted text-xl">
        {def.emoji}
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="text-sm font-semibold text-text">{def.name}</p>
          {showCategory && (
            <span className="rounded-full bg-surfaceMuted px-1.5 py-0.5 text-[11px] font-medium text-text-muted">
              {def.category}
            </span>
          )}
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-text-muted">
          {def.tagline}
        </p>
      </div>

      {/* Actions */}
      {active && activeGoal ? (
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
            <Check className="h-3 w-3" strokeWidth={2.5} />
            Active
          </span>
          {allowEdit && (
            <button
              type="button"
              onClick={() => onEdit(activeGoal)}
              title="Edit goal"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-text-subtle transition hover:bg-surfaceMuted hover:text-text"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRemove(def)}
            title="Archive goal"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-text-subtle transition hover:bg-destructive-soft hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0"
          onClick={() => onAdd(def)}
        >
          Add
        </Button>
      )}
    </div>
  );
}
