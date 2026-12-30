# Stickify

- `app/` is the whole app: plain scripts in one global scope, no build step. `tests/run.sh` checks it in a browser.
- `windows/` is the Windows program (Go, Wails, WebView2) around the packed app. `win-start.js` and `win-end.js` are the parts of the page that only the program has. `update.go` is the updater. `third_party/go-webview2` is a changed copy, see `STICKIFY-CHANGES.txt` there.
- `download/` is for people, `updates/` is what installed copies read.

## Sending out an update

Everybody's Stickify fetches `updates/latest.json` from `main` and installs what it names. Pushing these files to `main` is the release, so test first.

1. Raise the version in `windows/wails.json`, `windows/update.go` and the "Stickify 2.4" line in `app/js/ui.js` (written without a last `.0`). `windows/build.py` checks that they agree.
2. `tests/run.sh`, then `tools/build.sh`. Tests of the updater: `cd windows && GOOS=windows go test -tags desktop,production -c`, and run the result on Windows or Wine.
3. Open `build/Stickify.exe` once on Windows or Wine.
4. `python3 tools/release.py "What is new, in a sentence or two."` The person reads this text in the app.
5. Commit and push to `main`. Copies in use see it within about five minutes, at their next start or within six hours.

Never change `updateSite` or rename the repository, its owner or `main`: copies already installed would stop finding updates.

`build.py` replaces some sentences about browsers with ones about Windows, and stops if it cannot find one. When a sentence in the app changes, change it there too.
