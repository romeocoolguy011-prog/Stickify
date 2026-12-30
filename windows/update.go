// Updates: looks for a newer Stickify in its GitHub repository, fetches it in the background and puts it
// in place when the program closes. The old one is kept until the new one has opened properly.
package main

import (
	"archive/zip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// Both are variables only so that a test build can be given others with -ldflags -X.
var (
	version    = "2.4.0" // build.py checks that wails.json and the page say the same
	updateSite = "https://raw.githubusercontent.com/romeocoolguy011-prog/Stickify/main/updates/"
)

const biggest = 200 << 20

// release is updates/latest.json in the repository.
type release struct {
	Version string `json:"version"`
	File    string `json:"file"`
	Size    int64  `json:"size"`
	Sha256  string `json:"sha256"`
	Notes   string `json:"notes"`
}

// ready.json: a checked new program waits in ready.exe.
type readyNote struct{ Version, Sha256, Notes string }

// swapped.json: what the last update did, until the new program has shown that it works.
type swapNote struct {
	Version, Notes, Old string
	Tries               int
	Good                bool
}

// UpdateInfo is what the page is told. State is none, ready, temp, locked or offline.
type UpdateInfo struct {
	State string `json:"state"`
	Now   string `json:"now"`
	New   string `json:"new"`
	Notes string `json:"notes"`
}

var (
	plainVersion = regexp.MustCompile(`^\d{1,4}\.\d{1,4}\.\d{1,4}$`)
	plainFile    = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.zip$`)
	plainSum     = regexp.MustCompile(`^[0-9a-f]{64}$`)
)

func newer(a, b string) bool {
	if !plainVersion.MatchString(a) || !plainVersion.MatchString(b) {
		return false
	}
	x, y := strings.Split(a, "."), strings.Split(b, ".")
	for i := range x {
		m, _ := strconv.Atoi(x[i])
		n, _ := strconv.Atoi(y[i])
		if m != n {
			return m > n
		}
	}
	return false
}

func (a *App) up(name string) string { return filepath.Join(a.home, "Update", name) }

func readNote(path string, v any) bool {
	b, err := os.ReadFile(path)
	return err == nil && json.Unmarshal(b, v) == nil
}

func writeNote(path string, v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	if err = os.WriteFile(path+".part", b, 0o644); err != nil {
		return err
	}
	return os.Rename(path+".part", path)
}

func sumOf(path string) string {
	f, err := os.Open(path)
	if err != nil {
		return ""
	}
	defer f.Close()
	h := sha256.New()
	if _, err = io.Copy(h, f); err != nil {
		return ""
	}
	return hex.EncodeToString(h.Sum(nil))
}

func within(path, dir string) bool {
	r, err := filepath.Rel(dir, path)
	return err == nil && r != ".." && !strings.HasPrefix(r, ".."+string(filepath.Separator))
}

// place says if the program can be replaced where it is.
func place(self string) string {
	tmp := os.TempDir()
	if q, err := filepath.EvalSymlinks(tmp); err == nil {
		tmp = q
	}
	if within(self, tmp) {
		return "temp" // started from inside the ZIP: Windows unpacks it to a passing folder
	}
	f, err := os.CreateTemp(filepath.Dir(self), ".stickify-*.part")
	if err != nil {
		return "locked"
	}
	f.Close()
	os.Remove(f.Name())
	return ""
}

func fetch(name string, limit int64, wait time.Duration) (io.ReadCloser, error) {
	c := http.Client{Timeout: wait, CheckRedirect: func(*http.Request, []*http.Request) error { return errors.New("sent somewhere else") }}
	q, err := http.NewRequest("GET", updateSite+name, nil)
	if err != nil {
		return nil, err
	}
	q.Header.Set("User-Agent", "Stickify/"+version)
	r, err := c.Do(q)
	if err != nil {
		return nil, err
	}
	if r.StatusCode != 200 {
		r.Body.Close()
		return nil, fmt.Errorf("%s: %s", name, r.Status)
	}
	return struct {
		io.Reader
		io.Closer
	}{io.LimitReader(r.Body, limit), r.Body}, nil
}

// CheckUpdate looks for a newer version and fetches it. The page calls it after it has opened.
func (a *App) CheckUpdate() UpdateInfo {
	a.updating.Lock()
	defer a.updating.Unlock()
	out := UpdateInfo{State: "none", Now: version}
	r, err := fetch("latest.json", 64<<10, 20*time.Second)
	if err != nil {
		log.Println("update:", err)
		out.State = "offline"
		return out
	}
	var rel release
	err = json.NewDecoder(r).Decode(&rel)
	r.Close()
	if err != nil || !plainVersion.MatchString(rel.Version) || !plainFile.MatchString(rel.File) || !plainSum.MatchString(rel.Sha256) || rel.Size < 1 || rel.Size > biggest {
		log.Println("update: latest.json makes no sense", err)
		out.State = "offline"
		return out
	}
	bad, _ := os.ReadFile(a.up("skip.txt"))
	if !newer(rel.Version, version) || string(bad) == rel.Version {
		return out
	}
	out.New, out.Notes = rel.Version, rel.Notes
	if out.State = place(a.self); out.State != "" {
		return out
	}
	out.State = "ready"
	var have readyNote
	if readNote(a.up("ready.json"), &have) && have.Version == rel.Version && sumOf(a.up("ready.exe")) == have.Sha256 {
		return out
	}
	if err = a.download(rel); err != nil {
		log.Println("update:", err)
		out.State = "offline"
	}
	return out
}

func (a *App) download(rel release) error {
	if err := os.MkdirAll(a.up(""), 0o755); err != nil {
		return err
	}
	pack := a.up("new.zip.part")
	defer os.Remove(pack)
	r, err := fetch(rel.File, rel.Size+1, 15*time.Minute)
	if err != nil {
		return err
	}
	defer r.Close()
	f, err := os.Create(pack)
	if err != nil {
		return err
	}
	h := sha256.New()
	n, err := io.Copy(io.MultiWriter(f, h), r)
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	if n != rel.Size || hex.EncodeToString(h.Sum(nil)) != rel.Sha256 {
		return errors.New("the download is not the file it should be")
	}
	z, err := zip.OpenReader(pack)
	if err != nil {
		return err
	}
	defer z.Close()
	for _, e := range z.File {
		if e.Name != "Stickify.exe" || e.UncompressedSize64 > biggest {
			continue
		}
		os.Remove(a.up("ready.json"))
		if err = unpack(e, a.up("ready.exe")); err != nil {
			os.Remove(a.up("ready.exe"))
			return err
		}
		return writeNote(a.up("ready.json"), readyNote{rel.Version, sumOf(a.up("ready.exe")), rel.Notes})
	}
	return errors.New("the ZIP has no Stickify.exe")
}

func unpack(e *zip.File, to string) error {
	r, err := e.Open()
	if err != nil {
		return err
	}
	defer r.Close()
	f, err := os.Create(to)
	if err != nil {
		return err
	}
	_, err = io.Copy(f, io.LimitReader(r, biggest)) // the reader checks the ZIP's own checksum at the end
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	b := make([]byte, 2)
	if f, err = os.Open(to); err != nil {
		return err
	}
	defer f.Close()
	if _, err = io.ReadFull(f, b); err != nil || string(b) != "MZ" {
		return errors.New("the new program is not a program")
	}
	return nil
}

// swap puts the waiting program where this one is. A program that runs can be renamed, but not overwritten.
func (a *App) swap() bool {
	var n readyNote
	if !readNote(a.up("ready.json"), &n) {
		return false
	}
	drop := func() { os.Remove(a.up("ready.json")); os.Remove(a.up("ready.exe")) }
	if !newer(n.Version, version) || n.Sha256 == "" || sumOf(a.up("ready.exe")) != n.Sha256 {
		drop()
		return false
	}
	if place(a.self) != "" {
		return false
	}
	next := filepath.Join(filepath.Dir(a.self), ".stickify-update.part")
	defer os.Remove(next)
	if err := copyFile(a.up("ready.exe"), next); err != nil || sumOf(next) != n.Sha256 {
		log.Println("update: copy", err)
		return false
	}
	old, err := setAside(a.self, a.up("old.exe"))
	if err != nil {
		log.Println("update: set aside", err)
		return false
	}
	if err = move(next, a.self); err != nil {
		log.Println("update: put in place", err)
		if e := move(old, a.self); e != nil {
			log.Println("update: put back", e)
		}
		hide(a.self, false)
		return false
	}
	if err = writeNote(a.up("swapped.json"), swapNote{Version: n.Version, Notes: n.Notes, Old: old}); err != nil {
		log.Println("update: note", err)
	}
	drop()
	return true
}

// setAside moves the running program away: to the settings folder, or beside itself when that is another drive.
func setAside(self, to string) (string, error) {
	os.Remove(to)
	if os.Rename(self, to) == nil {
		return to, nil
	}
	to = beside(self, filepath.Base(to))
	os.Remove(to)
	err := os.Rename(self, to)
	if err == nil {
		hide(to, true)
	}
	return to, err
}

func beside(self, name string) string { return filepath.Join(filepath.Dir(self), ".stickify-"+name) }

// goBack puts the program from before the update in place again.
func (a *App) goBack(old string) bool {
	b := make([]byte, 2)
	f, err := os.Open(old)
	if err == nil {
		_, err = io.ReadFull(f, b)
		f.Close()
	}
	if err != nil || string(b) != "MZ" {
		log.Println("update: nothing to go back to", err)
		return false
	}
	bad, err := setAside(a.self, a.up("failed.exe"))
	if err != nil {
		log.Println("update: go back", err)
		return false
	}
	if err = move(old, a.self); err != nil {
		log.Println("update: go back", err)
		_ = move(bad, a.self)
	}
	hide(a.self, false)
	return err == nil
}

func copyFile(from, to string) error {
	r, err := os.Open(from)
	if err != nil {
		return err
	}
	defer r.Close()
	f, err := os.OpenFile(to, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0o755)
	if err != nil {
		return err
	}
	_, err = io.Copy(f, r)
	if err == nil {
		err = f.Sync()
	}
	if e := f.Close(); err == nil {
		err = e
	}
	return err
}

// beforeWindow runs before anything is shown. It answers true when another program was started in this one's place.
func (a *App) beforeWindow() bool {
	for _, s := range os.Args[1:] {
		if p, ok := strings.CutPrefix(s, "--after="); ok {
			if id, err := strconv.Atoi(p); err == nil && id > 0 {
				waitFor(id, 40*time.Second)
			}
		}
	}
	if os.MkdirAll(a.up(""), 0o755) != nil || !onlyOne(a.up("lock")) {
		return false // another Stickify is open: this one only hands its files over
	}
	var s swapNote
	if readNote(a.up("swapped.json"), &s) {
		switch {
		case s.Version != version || s.Good: // replaced by hand since, or all is well
			os.Remove(s.Old)
			os.Remove(a.up("swapped.json"))
		case s.Tries >= 2: // it never got as far as showing its page: back to the one before
			log.Println("update:", version, "did not open, going back")
			_ = os.WriteFile(a.up("skip.txt"), []byte(version), 0o644)
			os.Remove(a.up("swapped.json"))
			if a.goBack(s.Old) {
				return a.start()
			}
		default:
			s.Tries++
			_ = writeNote(a.up("swapped.json"), s)
		}
	}
	os.Remove(a.up("failed.exe"))
	os.Remove(beside(a.self, "failed.exe"))
	return a.swap() && a.start() // one that was fetched but not put in place, because the computer was switched off
}

// start opens the program that is now in this one's place. It waits until this one has ended.
func (a *App) start() bool {
	c := exec.Command(a.self, append([]string{"--after=" + strconv.Itoa(os.Getpid())}, a.waiting...)...)
	c.Dir = filepath.Dir(a.self)
	if err := c.Start(); err != nil {
		log.Println("update: start", err)
		return false
	}
	_ = c.Process.Release()
	return true
}

// Opens tells the program that its page works, and the page if this is the first time since an update.
func (a *App) Opens() UpdateInfo {
	out := UpdateInfo{State: "none", Now: version}
	var s swapNote
	if readNote(a.up("swapped.json"), &s) && s.Version == version && !s.Good {
		s.Good = true
		_ = writeNote(a.up("swapped.json"), s)
		out.New, out.Notes = version, s.Notes
	}
	return out
}

// Restart closes the program after the page has saved, and opens the new one.
func (a *App) Restart() {
	a.restart.Store(true)
	a.remember(a.ctx)
	a.Leave()
}

// afterWindow runs when the window has closed.
func (a *App) afterWindow() {
	if a.updating.TryLock() { // not in the middle of a download
		a.swap()
	}
	if a.restart.Load() {
		a.waiting = nil
		a.start()
	}
}
