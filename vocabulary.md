# vocabulary.md — JavaScript-Whitelist

Terms used in this extension, in the code, and in the Firefox UI.

## Extension and packaging

| Term | Meaning |
|---|---|
| WebExtension | A Firefox add-on written with the WebExtension APIs (this project: Manifest V2, plain JavaScript). |
| `manifest.json` | The add-on definition: name, version, permissions, background script, icons, options page. |
| Manifest V2 | The extension platform generation this add-on uses. Its `webRequestBlocking` permission has no direct Manifest V3 equivalent. |
| XPI | A signed add-on package (a zip). Shipped at `dist/whitelist_javascript-1.8.5resigned1.xpi`. |
| AMO | addons.mozilla.org, where the signed build is published as “Whitelist or Blacklist JavaScript”. |
| Signing | Mozilla signs the package; editing files inside a signed XPI invalidates the signature and requires a new upload. |
| Unpacked source | The repo root as-is: `manifest.json`, `background.js`, `popup/`, `data/` loaded directly for development. |
| GUID | The fixed add-on ID, `veto@myridia.com`. |
| Permission | An API grant declared in `manifest.json` (`storage`, `<all_urls>`, `webRequest`, `webRequestBlocking`, `tabs`, `downloads`, `contextMenus`, `clipboardWrite`). |

## Runtime components

| Term | Meaning |
|---|---|
| Background script | `background.js`; the persistent logic (blocking, icons, storage). Runs as a non-persistent event page (`"persistent": false`), so in-memory state such as the tab list can be lost when Firefox unloads it. |
| Browser action | The **toolbar icon** (`browser.browserAction`). Shows hazard/OK for the current site; clicking toggles that site in the whitelist. |
| Page action | The **address-bar icon** (`browser.pageAction`). Shows hazard/OK for each tab; clicking opens the inspect popup. This is the icon that used to be the magnifier. |
| Popup | The small panel opened from an icon. Here: `popup/complete.html` (inspect/fine-tune list) and `popup/loading.html`. |
| Inspect popup | `popup/complete.html`, titled “Fine Tune blocking”: lists the JavaScript sources and sub-frame URLs recorded for the tab, offers a Copy button per URL, and lets you fine-tune them. The table is a Block list on an allowed site and an Allow list on a blocked site. Opened by the page action; the top-level page URL itself is not listed. |
| Copy | Per-row button in the inspect popup; writes the URL to the clipboard (`navigator.clipboard`, `document.execCommand` fallback). Requires the `clipboardWrite` permission. |
| Options page | `data/options/index.html`: the global whitelist manager (list type, entries, wildcard, import/export, fine blocks and fine allows). |
| Event page | A background page that Firefox may unload and restart; listeners re-register, but variables reset. |

## Icons and states

| Term | Meaning |
|---|---|
| Hazard icon | `data/icons/{16,32,64}.png`. State: JavaScript is **blocked** on the site. Also the page action's manifest default. |
| OK icon | `data/icons/n/{16,32,64}.png`. State: JavaScript is **allowed** on the site. |
| Icon state | Per-site result of the whitelist check, shown in both the toolbar and address bar. |
| Magnifier icon | `data/icons/i/*`: the old inspect icon. No longer referenced; kept as legacy files. |
| Title | The tooltip set per icon: “JavaScript is enabled” / “JavaScript is disabled”. |

## List model

| Term | Meaning |
|---|---|
| Whitelist | `list_type = "whitelist"` (default). JavaScript is blocked on every site except listed ones. |
| Blacklist | `list_type = "blacklist"`. JavaScript is allowed everywhere except listed sites. |
| Entry | One stored hostname, with `{wild: 0|1}`. Stored under the hostname key in `storage.local`. |
| Hostname | The full host of a page, e.g. `www.example.com` (no scheme, no path, lowercased by the URL parser). |
| Base domain | The registrable domain computed by `get_domain()`, e.g. `example.com` or `example.co.uk`; used by wildcard matching. |
| Wildcard | An entry flag (`wild: 1`) that makes the base domain cover all its subdomains. Without it, only the exact hostname matches. |
| Toggle | Adding or removing the current site's hostname by clicking the toolbar icon. |
| Second-level TLD | A suffix such as `co.uk` or `com.au`, listed in `SECOND_LEVEL_TLDS`, so the base domain is not cut one label too short. |
| `list_type` | Stored key selecting whitelist or blacklist mode. |
| `auto_reload` | Stored flag: reload the active tab after a toggle (default on). |
| Settings | The options page, reached via the toolbar icon's context menu (“Settings”). |

## Blocking

| Term | Meaning |
|---|---|
| Request blocking | Preventing JavaScript from running using `webRequest` plus a response-header rewrite. |
| `onHeadersReceived` | Listener that inspects response headers for `main_frame` and `sub_frame` requests and adds a CSP to blocked pages. |
| CSP injection | The mechanism: the extension appends `Content-Security-Policy: script-src *; worker-src 'none'` to a blocked frame's response headers. The relaxed `script-src` lets script requests be observed and canceled by `onBeforeRequest`, while inline/eval scripts and workers stay blocked. |
| `script-src *; worker-src 'none'` | The CSP used on blocked documents: external scripts are allowed by CSP so `onBeforeRequest` can record them and cancel them unless they are fine-allowed; inline scripts, `eval`, and workers are still forbidden. |
| `main_frame` | The top-level page request. |
| `sub_frame` | An iframe request. |
| `onBeforeRequest` | Listener that records `script` and `sub_frame` URLs for the inspect popup and cancels requests. On a blocked document, script requests are canceled unless their URL is fine-allowed; fine-blocked URLs are canceled everywhere. Applies to `script`, `xmlhttprequest`, `sub_frame` types. |
| Fine-block | Blocking one exact URL regardless of whether its domain is allowed. Stored in `fine_blocked_urls`. |
| Fine-allow | Allowing one exact script or sub-frame URL on an otherwise blocked site. Stored in `fine_allowed_urls`; inline scripts stay blocked. |
| Inspect | Viewing the requests recorded for a tab in the popup. |
| Recorded request | A URL pushed to `tabs[tabId].scripts`: every `script` request and every `sub_frame` URL. The top-level `main_frame` URL is not recorded. Deduplicated and sorted. |
| Fine-blocked sources | The options-page table of URLs in `fine_blocked_urls`; removing a row unblocks that URL everywhere. |
| Fine-allowed sources | The options-page table of URLs in `fine_allowed_urls`; removing a row stops allowing that script or frame on blocked sites. |

## Storage

| Term | Meaning |
|---|---|
| `browser.storage.local` | The extension's local key-value store; everything (mode, flags, host entries, fine blocks, fine allows) lives here. |
| Host entry | A key that is a valid hostname (or IP) with the value `{wild: 0|1}`. |
| `fine_blocked_urls` | Array of exact URLs canceled by `onBeforeRequest`. Global, not per site. |
| `fine_allowed_urls` | Array of exact script and sub-frame URLs allowed on blocked sites. Global, not per site. |
| `fine_blocks` | Field read into the background state but not used by the current logic; legacy. |
| `show_inspect_icon` | Removed setting from the old magnifier page action. Older stored profiles and exports may still contain the key; it is ignored. |
| Export / Import | JSON dump/restore of `storage.local`, with entries validated through `check_valid_host()` on import. |

## Files

| Path | Role |
|---|---|
| `background.js` | Blocking, icon state, toggle, fine-block/fine-allow storage, context menu. |
| `manifest.json` | Add-on definition. |
| `popup/complete.html`, `popup/js/popup.js` | Inspect/fine-tune popup (page action). |
| `popup/loading.html` | Placeholder popup page. |
| `data/options/index.html`, `data/options/js/options.js` | Options page: whitelist management, import/export, fine-block and fine-allow removal. |
| `data/icons/` | Hazard icons, `n/` allowed-state icons, `i/` legacy magnifier icons. |
| `dist/` | Signed XPI as published; not the source of truth. |
| `pages/public/` | Static documentation site (GitHub Pages workflow). |
| `ask.sh`, `ask.d/` | Task menu: list source, list signed package, load-unpacked steps, `web-ext run`. |
| `javascript-whitelist.svg` | README logo. |
