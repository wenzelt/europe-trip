# Design review

## Brief

Family travel journal for friends and relatives, plus a draft route plan. December 2026 redesign: "mobile friendly and less cluttered". Native HTML and CSS, no build step.

## Direction

- **One of each.** The journal has one navigation, one hero, one list, one map and one route summary. Removed: the folder tabs, statistics tiles, preview pane, Journal/Map switch, tilted route slips, postcard footer and photo captions.
- **Phone first.** One column; two from 900px, with the map standing beside the stories. On touch screens one finger scrolls past the journal map and two fingers move it.
- **Tools when they are needed.** Search and the status filter appear from six published stories (`TOOLS_FROM`). The newest story comes first.
- **Route plan: nothing floats over the map.** The map sits above the stage list on a phone and to its right from 760px or in phone landscape. A tapped stage takes the place of the list. Removed: title card, statistics bar, replay animation and fullscreen button.
- **Markers.** Filled for a long stay, outlined for a stop on the way. Places visited twice show both station numbers; more than two merged stops show a count and open a picker.
- **Colour:** off-white and sea blue with one accent, from the photographs. Light and dark.
- **Type:** Bricolage Grotesque for headings, Figtree for text, self-hosted under the SIL OFL.
- Tokens live in `tokens.css` and are shared by `design-system.css` and `plan.css`.

## Accessibility and behaviour

- Skip link, visible focus, modal semantics, clear empty and error states, 44px controls, reduced motion respected.
- Theme: system preference, a toggle on both pages and a saved choice (`journal-theme`) applied before first paint.
- Story photographs are cropped to 4:5 in the list and shown whole in the article.

## Verification

- `scripts/*.test.mjs` and both validators.
- Headless Chrome at 320, 390, 768 and 1440px, phone landscape and dark mode: no sideways scroll, no script errors. The journal was also checked with eight stories.

## Known limits

- The coast photographs in `assets/found/` are Wikimedia Commons images; see `credits.json`. Two of the four are in use.
