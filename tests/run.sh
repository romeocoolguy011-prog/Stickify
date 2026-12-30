#!/bin/bash
# Run every check of the app side by side. Needs Node and Playwright with Chromium.
cd "$(dirname "$0")"
one() { echo "$*: $(timeout 90 node "$1.js" $2 2>&1 | grep -aE 'passed|FAIL|TEST|ERR|errors' | tr '\n' ' ')"; }
for t in "web" "t1" "t3" "t4" "n1 a" "n1 b" "n1 c" "t5 a" "t5 b" "t5 c"; do one $t & done; wait
