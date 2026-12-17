# Besder design quality contract

Preserve the existing brand, Jewish calendar/goal functionality, and desktop/mobile continuity. Prefer refinement over wholesale redesign. Do not introduce UI primitives when an existing shared primitive can be reused.

## Dimensions and hierarchy
- Mobile interactive controls: 44 × 44 CSS px minimum hit area, primary action and ordinary inputs 48 px high. Icon artwork can be 16–24 px. Dense calendar events and native text editing require an alternative accessible action, not overlapping hit regions.
- Use 4/8/12/16/24/32 px spacing, mobile page gutter 16 px, control radius 8 px, card radius 12 px, bottom sheet radius 16 px. Pills are for status/segmented meaning, not every action.
- Body text 14–16 px; mobile input text 16 px; supporting text 12–13 px. Tiny timeline labels only where density genuinely requires them. Avoid light-on-light contrast.
- One primary action per task; group related items with whitespace and dividers before adding cards. Do not make status color the only indicator.

## Scrolling and overlays
- One primary vertical scroll owner on phone screens. Dedicated maps and sheets are exceptions. Desktop side panels may scroll independently when necessary.
- No fixed-height scrolling panel inside a phone page by default. Preserve calendar time navigation and drag behavior when changing scroll ownership.
- Use native top-layer responsive dialogs for new modal work, with labeled title, Escape/backdrop/close behavior, background inertness, focus restoration, one scrollable body and accessible fixed footer. Do not put a second scrollable list in the sheet unless necessary.
- Respect safe-area insets, keyboard/visual viewport, reduced motion and zoom. Never hide overflow to conceal an unfixed layout problem.
- Prefer wrapping long content to clipping; test Hebrew/RTL and large fonts. Use real button semantics and visible focus.

## Regression checklist before merge
- Run typecheck, production build and unit tests.
- Check 320, 375, 390, 430, 768 and desktop widths; keyboard open and closed; iOS Safari and Android Chrome.
- Calendar: Now, focused event handoff, date changes, timeline preferences, dragging/resizing, short and overlapping events, bottom navigation and add button.
- Shuls: location search, changing filters, keyboard, long labels, no results, slow results, dismissal and focus return.
- Goals: complete, edit, log and menu; long titles and accidental taps.
- Settings: back navigation, account/device save states, search and error feedback.
- Confirm no horizontal overflow, no hidden action buttons, focus obscured by fixed navigation, or competing vertical scrolls.
- Record what was tested, what is outstanding, and screenshots where available. Never claim visual QA from a successful build alone.
