#!/bin/sh
# id: 2
# group: PACKAGE
# desc: Show signed package contents

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT" || exit 1

if [ -z "$(ls dist/*.xpi 2>/dev/null)" ]; then
  printf "FAIL no signed xpi in dist/\n"
  exit 1
fi

unzip -l dist/*.xpi
