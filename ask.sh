#!/bin/sh

ROOT=$(cd "$(dirname "$0")" && pwd)
TASKS_DIR="$ROOT/ask.d"

task_meta() {
  sed -n "s/^# $2: //p" "$1" | head -n1
}

task_id() {
  task_meta "$1" id
}

group_rank() {
  case "$1" in
    SETUP) printf '0' ;;
    INFO) printf '1' ;;
    PACKAGE) printf '2' ;;
    DOCS) printf '3' ;;
    DEV) printf '4' ;;
    *) printf '9' ;;
  esac
}

list_tasks() {
  for f in "$TASKS_DIR"/*.sh; do
    [ -f "$f" ] || continue
    groups=$(task_meta "$f" group | tr ',' ' ')
    id=$(task_id "$f")
    desc=$(task_meta "$f" desc)
    for group in $groups; do
      [ -n "$group" ] || continue
      printf '%s|%s|%s|%s|%s\n' "$(group_rank "$group")" "$id" "$group" "$desc" "$f"
    done
  done | sort -t'|' -k1,1n -k2,2n
}

show_menu() {
  printf "%s\n" '  ┌─────┬──────────────────────────────────────────────┐'
  printf '  │  ID │ %-44s │\n' "Description"
  printf "%s\n" '  ├─────┼──────────────────────────────────────────────┤'
  last_group=""
  list_tasks | while IFS='|' read -r rank id group desc file; do
    if [ "$group" != "$last_group" ]; then
      [ -z "$last_group" ] || printf "%s\n" '  ├─────┼──────────────────────────────────────────────┤'
      printf '  │     │ %-44s │\n' "$group"
      last_group=$group
    fi
    printf '  │ %2s  │ %-44s │\n' "$id" "$desc"
  done
  printf "%s\n" '  ├─────┼──────────────────────────────────────────────┤'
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

  case "$task" in
    ''|*[!0-9]*)
      printf "  Unknown task: %s\n" "$task"
      printf "\n"
      continue
      ;;
  esac

  task_file=""
  for f in "$TASKS_DIR"/*.sh; do
    [ -f "$f" ] || continue
    if [ "$(task_id "$f")" = "$task" ]; then
      task_file=$f
      break
    fi
  done

  if [ -n "$task_file" ]; then
    sh "$task_file"
    rc=$?
    [ "$rc" -eq 0 ] || printf "  Task %s exited with code %s.\n" "$task" "$rc"
  else
    printf "  Unknown task: %s\n" "$task"
  fi

  printf "\n"
done
