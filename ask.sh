#!/bin/sh

ROOT=$(cd "$(dirname "$0")" && pwd)

show_menu() {
  printf "%s\n" '  ┌─────┬──────────────────────────────────────────────┐'
  printf '  │  ID │ %-44s │\n' "Description"
  printf "%s\n" '  ├─────┼──────────────────────────────────────────────┤'
  printf '  │ %2s  │ %-44s │\n' "1" "List unpacked source files"
  printf '  │ %2s  │ %-44s │\n' "2" "Show signed package contents"
  printf '  │ %2s  │ %-44s │\n' "3" "Show Firefox load-unpacked steps"
  printf '  │ %2s  │ %-44s │\n' "0" "Exit"
  printf "%s\n" '  └─────┴──────────────────────────────────────────────┘'
}

printf "\n  JavaScript-Whitelist - Task Runner\n\n"

while true; do
  show_menu

  printf "  Enter Task ID: "
  read -r task || exit 0

  if [ "$task" = "0" ]; then
    printf "  Goodbye!\n"
    exit 0
  fi

  if [ "$task" = "1" ]; then
    cd "$ROOT" || exit 1
    find . -type f -not -path './.git/*' -not -path './dist/*' -not -name '*~' | sort
  elif [ "$task" = "2" ]; then
    cd "$ROOT" || exit 1
    unzip -l dist/*.xpi
  elif [ "$task" = "3" ]; then
    printf "  Firefox: about:debugging > This Firefox > Load Temporary Add-on\n"
    printf "  Select %s/manifest.json\n" "$ROOT"
    printf "  The unpacked source files are the source of truth; dist/*.xpi is signed.\n"
  else
    printf "  Unknown task: %s\n" "$task"
  fi

  sleep 2
  printf "\n"
done
