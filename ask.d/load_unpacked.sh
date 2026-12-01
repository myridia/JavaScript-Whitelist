#!/bin/sh
# id: 3
# group: DOCS
# desc: Show Firefox load-unpacked steps

ROOT=$(cd "$(dirname "$0")/.." && pwd)

printf "  Firefox: about:debugging#/runtime/this-firefox\n"
printf "  Click: Load Temporary Add-on\n"
printf "  Select: %s/manifest.json\n" "$ROOT"
printf "  Reload the test page to see the CSP behavior.\n"
printf "  Temporary add-ons last until Firefox restarts.\n"
