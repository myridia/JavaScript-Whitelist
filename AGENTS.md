# Project: JavaScript-Whitelist

## Overview
Firefox WebExtension that toggles JavaScript execution per-site. Default is
JavaScript disabled; only whitelisted domains (with optional wildcard) may run
it. Toolbar button toggles the current site; a preferences page manages the
list (add/remove, clear, import/export, wildcard per entry).

Published on AMO as "Whitelist or Blacklist JavaScript"
(`https://addons.mozilla.org/en-US/firefox/addon/whitelist-javascript/`),
GUID `veto@myridia.com`, author `veto64`. Source repo:
`https://github.com/veto64/JavaScript-Whitelist`. License: GPL-3.0-only.

## Stack
- Plain JavaScript WebExtension (Manifest V2), no build step.
- `background.js` — background script (webRequest blocking, toolbar toggle, host state).
- `popup/` — toolbar popup UI (`popup.js`, `complete.html`, `loading.html`).
- `data/options/` — preferences page (`options.js`, `index.html`).
- `data/icons/` — 16/32/64 px icons (+ `n/` variants).
- `manifest.json` — permissions: storage, <all_urls>, webRequest,
  webRequestBlocking, tabs, downloads.

## Structure
- Source files live at the repo root (unpackaged form).
- `dist/whitelist_javascript-1.8.5resigned1.xpi` — the signed build as shipped
  on AMO (a zip; `unzip` to inspect). Not the source of truth; edit the
  unpacked files and repack/sign to publish.
- `pages/public/` — static documentation site deployed by `.github/workflows/pages.yml`.
- `ask.sh` — generated menu; each task is a file in `ask.d/` with `# id:`,
  `# group:` and `# desc:` headers. There is no compile/build step.
- `ask.d/source.sh` — list unpacked source files.
- `ask.d/package.sh` — list contents of the signed XPI.
- `ask.d/load_unpacked.sh` — print Firefox load-unpacked steps.

## Conventions
- No build tooling; the unpacked files are the source.
- The user runs `ask.sh`; the agent never runs it. Adding a task means dropping
  a new `ask.d/*.sh` with the three metadata headers; the menu is generated.
- Do not commit `META-INF/` signature artifacts — they belong to the signed
  package only.