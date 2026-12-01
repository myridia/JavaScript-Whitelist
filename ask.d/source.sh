#!/bin/sh
# id: 1
# group: INFO
# desc: List unpacked source files

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT" || exit 1

find . -type f -not -path './.git/*' -not -path './dist/*' -not -name '*~' | sort
