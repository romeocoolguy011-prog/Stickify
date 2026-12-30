#!/bin/bash
# Build the Windows program: build/Stickify.exe. Needs Python 3, Go, and Wails (go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.7).
set -e -o pipefail
cd "$(dirname "$0")/.."; WAILS=${WAILS:-$(command -v wails || echo "$(go env GOPATH)/bin/wails")}
python3 tools/pack.py; python3 windows/build.py; python3 tools/licenses.py
cd windows; rm -f build/bin/Stickify.exe
"$WAILS" build -platform windows/amd64 -skipbindings -s -trimpath -ldflags "-s -w" -webview2 download > ../build/wails.txt 2>&1 || { cat ../build/wails.txt; exit 1; }
cp build/bin/Stickify.exe ../build/Stickify.exe; ls -la ../build/Stickify.exe
