#!/bin/sh
# id: 5
# group: SETUP
# desc: Check/install web dev requirements

missing=0

check_cmd() {
  if command -v "$1" >/dev/null 2>&1; then
    printf "  ok    %-8s %s\n" "$1" "$(command -v "$1")"
    return 0
  fi
  printf "  FAIL  %-8s not found\n" "$1"
  return 1
}

printf "task 5: web dev requirements\n\n"

check_cmd node || missing=$((missing + 1))
check_cmd npm || missing=$((missing + 1))
check_cmd web-ext || missing=$((missing + 1))

if [ "$missing" -gt 0 ]; then
  printf "\n"
  if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
    if ! command -v web-ext >/dev/null 2>&1; then
      printf "Installing web-ext globally...\n"
      if npm install --global web-ext 2>/dev/null; then
        printf "  ok    web-ext installed\n"
        missing=$((missing - 1))
      else
        printf "  retrying with sudo...\n"
        if command -v sudo >/dev/null 2>&1 && sudo npm install --global web-ext; then
          printf "  ok    web-ext installed\n"
          missing=$((missing - 1))
        else
          printf "FAIL could not install web-ext (try: sudo npm install --global web-ext)\n"
          exit 1
        fi
      fi
    fi
  else
    printf "Install Node.js/npm first:\n"
    printf "  sudo apt-get update\n"
    printf "  sudo apt-get install -y nodejs npm\n"
    printf "Then re-run task 5 or: npm install --global web-ext\n"
    exit 1
  fi
fi

if [ "$missing" -gt 0 ]; then
  exit 1
fi

printf "\n  all web dev requirements: ok\n"
