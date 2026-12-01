<img src="javascript-whitelist.svg" alt="JavaScript Whitelist" width="120">

# JavaScript-Whitelist

Firefox WebExtension that blocks JavaScript by default and runs it only on allowed sites.

## Features

- Toolbar button toggles JavaScript for the current hostname.
- Options page adds, removes, searches, imports and exports entries.
- Wildcard entries allow all subdomains of a base domain.
- Whitelist mode (default) and blacklist mode.
- Works fully offline; no remote service.

## Install

Install “Whitelist or Blacklist JavaScript” from Add-ons Mozilla:
https://addons.mozilla.org/en-US/firefox/addon/whitelist-javascript/

For local development, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json` in this repository. The unpacked files at the repository root are the source of truth; `dist/*.xpi` is the signed AMO package.

## Project layout

- `background.js` — request blocking, hostname state and toolbar icon.
- `popup/` — page-action popup showing mode and scripts seen for the tab.
- `data/options/` — options page.
- `data/icons/` — toolbar and extension icons.
- `pages/public/` — documentation site deployed by GitHub Pages.
- `ask.sh` / `ask.d/` — generated task menu; there is no compile step.

## License

GPL-3.0-only. See `LICENSE`.
