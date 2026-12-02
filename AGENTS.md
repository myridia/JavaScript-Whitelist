# Project: JavaScript-Whitelist

## Overview
Firefox WebExtension that toggles JavaScript execution per-site. Default is
JavaScript disabled; only whitelisted domains (with optional wildcard) may run
it. Toolbar button toggles the current site; the address-bar icon shows the same
hazard/OK state per tab and opens the inspect/fine-tune popup (block or allow
individual sources); a preferences page manages the list (add/remove, clear,
import/export, wildcard per entry).

Published on AMO as "Whitelist or Blacklist JavaScript"
(`https://addons.mozilla.org/en-US/firefox/addon/whitelist-javascript/`),
GUID `veto@myridia.com`, author `veto64`. Source repo:
`https://github.com/veto64/JavaScript-Whitelist`. License: GPL-3.0-only.

## Stack
- Plain JavaScript WebExtension (Manifest V2), no build step.
- `background.js` — background script (webRequest blocking, toolbar toggle,
  per-tab page-action icon/title, host state).
- `popup/` — `complete.html` inspect popup (opened by the address-bar icon;
  lists JS sources and frames, Copy button per URL, fine-block/fine-allow),
  `popup.js`, `loading.html`.
- `data/options/` — preferences page (`options.js`, `index.html`).
- `data/icons/` — 16/32/64 px hazard icons, allowed state under `n/`; `i/`
  holds unused legacy magnifier icons.
- `manifest.json` — permissions: storage, contextMenus, <all_urls>, webRequest,
  webRequestBlocking, tabs, downloads, clipboardWrite.

## Structure
- Source files live at the repo root (unpackaged form).
- `dist/whitelist_javascript-1.8.5resigned1.xpi` — the signed build as shipped
  on AMO (a zip; `unzip` to inspect). Not the source of truth; edit the
  unpacked files and repack/sign to publish.
- `pages/public/` — static documentation site deployed by `.github/workflows/pages.yml`;
  `test.html` + `test.js` + `test-frame.html` form a JavaScript blocking test page.
- `vocabulary.md` — glossary of extension components and terms.
- `ask.sh` — generated menu; each task is a file in `ask.d/` with `# id:`,
  `# group:` and `# desc:` headers. There is no compile/build step.
- `ask.d/source.sh` — list unpacked source files.
- `ask.d/package.sh` — list contents of the signed XPI.
- `ask.d/load_unpacked.sh` — print Firefox load-unpacked steps.

## Conventions
- No build tooling; the unpacked files are the source.
- Icons: toolbar (browser action) and address bar (page action) both show the
  hazard icon when JavaScript is blocked and the `n/` OK icon when allowed. The
  page action is always shown on http(s) tabs and opens `popup/complete.html`
  (inspect/fine-tune); there is no separate inspect-icon toggle.
- The user runs `ask.sh`; the agent never runs it. Adding a task means dropping
  a new `ask.d/*.sh` with the three metadata headers; the menu is generated.
- Do not commit `META-INF/` signature artifacts — they belong to the signed
  package only.