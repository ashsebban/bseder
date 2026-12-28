"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/cn";

const LINE_HEIGHT = 28;

type FontChoice = "sans" | "serif" | "mono";

const FONT_STYLES: Record<FontChoice, React.CSSProperties> = {
  sans: { fontFamily: "inherit" },
  serif: { fontFamily: "Georgia, 'Times New Roman', serif" },
  mono: { fontFamily: "ui-monospace, 'Cascadia Code', Menlo, monospace" },
};

const FONT_CYCLE: FontChoice[] = ["sans", "serif", "mono"];

// Standard Hebrew alphabet + common punctuation
const HEBREW_ROWS = [
  ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י"],
  ["כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ", "ק", "ר"],
  ["ש", "ת", "ך", "ם", "ן", "ף", "ץ", "׳", "״", "–"],
];

function storageKey(isoDate: string) {
  return `bseder_scratch_${isoDate}`;
}

export function hasNotes(isoDate: string) {
  try { return !!localStorage.getItem(storageKey(isoDate)); } catch { return false; }
}

export function DayScratchpad({ isoDate, className }: { isoDate: string; className?: string }) {
  const key = storageKey(isoDate);
  const [text, setText] = useState("");
  const [rtl, setRtl] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [font, setFont] = useState<FontChoice>("sans");
  const [copied, setCopied] = useState(false);
  const [saveFailed,setSaveFailed] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try { setText(localStorage.getItem(key) ?? ""); setSaveFailed(false); } catch { setText(""); setSaveFailed(true); }
  }, [key]);

  function handleChange(value: string) {
    setText(value);
    try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); setSaveFailed(false); } catch { setSaveFailed(true); }
  }

  function handleCopy() {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    });
  }

  function cycleFont() {
    setFont((f) => FONT_CYCLE[(FONT_CYCLE.indexOf(f) + 1) % FONT_CYCLE.length]);
  }

  function toggleRtl() {
    const next = !rtl;
    setRtl(next);
    if (!next) setShowKeyboard(false);
  }

  const insertChar = useCallback((char: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const newText = text.slice(0, start) + char + text.slice(end);
    handleChange(newText);
    // Restore cursor after React re-render
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + char.length, start + char.length);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  return (
    <div
      className={cn("flex flex-col overflow-hidden rounded-2xl", className)}
      style={{ border: "1px solid rgba(210, 220, 240, 0.8)" }}
    >
      {/* Header */}
      <div
        className="shrink-0 flex items-center justify-between gap-2 border-b px-3 py-0.5"
        style={{ backgroundColor: "#fdf8ee", borderColor: "rgba(225, 205, 160, 0.45)" }}
      >
        <p
          className="hidden text-xs font-semibold md:block"
          style={{ color: "rgba(175, 135, 90, 0.75)" }}
        >
          Notes
        </p>

        <div className="ml-auto flex items-center gap-1">
          {/* Font toggle */}
          <button
            type="button"
            onClick={cycleFont}
            title={`Font: ${font}`}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-sm md:h-8 md:w-8 md:text-xs font-semibold transition hover:bg-amber-100/60"
            style={{ color: "rgba(175, 135, 90, 0.75)" }}
          >
            Aa
          </button>

          {/* RTL / Hebrew toggle */}
          <button
            type="button"
            onClick={toggleRtl}
            aria-label={rtl ? "Switch to left-to-right writing" : "Switch to right-to-left writing"}
            title={rtl ? "Switch to LTR" : "Switch to RTL (Hebrew)"}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-md text-sm font-semibold transition md:h-8 md:w-8 md:text-[13px]",
              rtl ? "bg-amber-100/80" : "hover:bg-amber-100/60",
            )}
            style={{ color: "rgba(175, 135, 90, 0.75)", fontFamily: "serif" }}
          >
            א
          </button>

          {/* Hebrew keyboard toggle (only when RTL active) */}
          {rtl && (
            <button
              type="button"
              onClick={() => setShowKeyboard((v) => !v)}
              title={showKeyboard ? "Hide keyboard" : "Show Hebrew keyboard"}
              className="hidden h-6 w-6 items-center justify-center rounded-md transition hover:bg-amber-100/60 md:flex"
              style={{ color: "rgba(175, 135, 90, 0.75)" }}
            >
              {showKeyboard ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}

          {/* Copy to clipboard */}
          <button
            type="button"
            onClick={handleCopy}
            title="Copy notes"
            aria-label="Copy notes"
            className={cn(
              "flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition md:min-h-0 md:h-6 md:px-1.5 md:text-[11px]",
              copied ? "bg-emerald-100/80 text-emerald-600" : "hover:bg-amber-100/60",
            )}
            style={copied ? undefined : { color: "rgba(175, 135, 90, 0.75)" }}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" strokeWidth={2.5} />
                <span>Copied</span>
              </>
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {/* Hebrew soft keyboard */}
      {rtl && showKeyboard && (
        <div
          className="hidden shrink-0 border-b px-3 py-2 md:block"
          style={{ backgroundColor: "#fdf6e8", borderColor: "rgba(225, 205, 160, 0.45)" }}
        >
          <div className="flex flex-col gap-1">
            {HEBREW_ROWS.map((row, ri) => (
              <div key={ri} className="flex justify-end gap-0.5">
                {row.map((char) => (
                  <button
                    key={char}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault(); // keep textarea focus
                      insertChar(char);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200/60 bg-white/80 text-sm transition hover:bg-amber-50 hover:border-amber-300 active:bg-amber-100"
                    style={{
                      color: "#5a3e1b",
                      fontFamily: "serif",
                      lineHeight: 1,
                    }}
                  >
                    {char}
                  </button>
                ))}
              </div>
            ))}
          </div>
          {/* Space + Backspace row */}
          <div className="mt-1 flex justify-end gap-0.5">
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); insertChar(" "); }}
              className="flex h-9 flex-1 items-center justify-center rounded-lg border border-amber-200/60 bg-white/80 text-[11px] text-amber-700/60 transition hover:bg-amber-50"
            >
              space
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                const el = textareaRef.current;
                if (!el) return;
                const start = el.selectionStart ?? text.length;
                const end = el.selectionEnd ?? text.length;
                if (start === end && start > 0) {
                  const newText = text.slice(0, start - 1) + text.slice(end);
                  handleChange(newText);
                  requestAnimationFrame(() => {
                    el.focus();
                    el.setSelectionRange(start - 1, start - 1);
                  });
                } else if (start !== end) {
                  const newText = text.slice(0, start) + text.slice(end);
                  handleChange(newText);
                  requestAnimationFrame(() => {
                    el.focus();
                    el.setSelectionRange(start, start);
                  });
                }
              }}
              className="flex h-9 w-14 items-center justify-center rounded-lg border border-amber-200/60 bg-white/80 text-[11px] text-amber-700/60 transition hover:bg-amber-50"
            >
              ⌫
            </button>
          </div>
        </div>
      )}

      <p className="px-3 py-1 text-xs text-slate-500 md:hidden" role="status">{saveFailed ? "Notes could not be saved on this device." : "Saved on this device"}</p>
      {/* Ruled paper */}
      <div
        className="beseder-note-paper relative min-h-[160px] flex-1 md:min-h-[180px]"
        style={{
          backgroundColor: "#fefcf7",
          backgroundImage: [
            `repeating-linear-gradient(
              transparent,
              transparent ${LINE_HEIGHT - 1}px,
              rgba(155, 195, 255, 0.55) ${LINE_HEIGHT - 1}px,
              rgba(155, 195, 255, 0.55) ${LINE_HEIGHT}px
            )`,
            rtl
              ? `linear-gradient(
                  to left,
                  transparent calc(var(--note-margin) - 1px),
                  rgba(230, 95, 105, 0.4) calc(var(--note-margin) - 1px),
                  rgba(230, 95, 105, 0.4) calc(var(--note-margin) + 1px),
                  transparent calc(var(--note-margin) + 1px)
                )`
              : `linear-gradient(
                  to right,
                  transparent calc(var(--note-margin) - 1px),
                  rgba(230, 95, 105, 0.4) calc(var(--note-margin) - 1px),
                  rgba(230, 95, 105, 0.4) calc(var(--note-margin) + 1px),
                  transparent calc(var(--note-margin) + 1px)
                )`,
          ].join(", "),
        }}
      >
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={rtl ? "התחל לכתוב…" : "Start writing…"}
          dir={rtl ? "rtl" : "ltr"}
          spellCheck
          aria-label="Daily notes"
          className="beseder-note-input relative block min-h-[160px] w-full resize-y bg-transparent text-base focus:outline-none placeholder:text-slate-400 md:absolute md:inset-0 md:h-full md:resize-none"
          style={{
            lineHeight: `${LINE_HEIGHT}px`,
            paddingTop: "2px",
            paddingInlineStart: "calc(var(--note-margin) + 10px)",
            paddingInlineEnd: "16px",
            paddingBottom: "16px",
            fontSize: "13px",
            color: "#374151",
            caretColor: "#6366f1",
            ...FONT_STYLES[font],
          }}
        />
      </div>
    </div>
  );
}
