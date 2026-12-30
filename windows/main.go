// Stickify for Windows: a window of its own around the app in frontend/dist.
// It uses WebView2, the web engine that is already part of Windows 10 and 11.
package main

import (
	"context"
	"embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"runtime/debug"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

//go:embed all:frontend/dist
var assets embed.FS

// App is what the page can ask Windows to do.
type App struct {
	ctx     context.Context
	home    string // projects and settings live here, wherever the .exe itself is
	win     window
	mu      sync.Mutex
	saves   map[string]*save
	count   int
	waiting []string // files to open once the page is ready
	leaving atomic.Bool
	busy    atomic.Bool // the page is still saving, so closing waits longer
	folder  string      // where the projects are
	files   sync.Mutex  // one change to the folder at a time

	self     string     // where this program is
	updating sync.Mutex // one look for updates at a time
	restart  atomic.Bool
}

type save struct {
	f    *os.File
	path string
}

type window struct {
	W, H int
	Max  bool
	Dir  string
}

// OpenedFile is a file given to the program from outside, such as with "Open with".
type OpenedFile struct {
	Name string `json:"name"`
	Data string `json:"data"`
	Mine bool   `json:"mine"` // it is in the projects folder already
}

const tooBig = 300 << 20

func newApp() *App {
	base, err := os.UserCacheDir() // %LocalAppData%
	if err != nil {
		base = os.TempDir()
	}
	a := &App{home: filepath.Join(base, "Stickify"), saves: map[string]*save{}, win: window{W: 1360, H: 860}}
	_ = os.MkdirAll(a.home, 0o755)
	if b, err := os.ReadFile(filepath.Join(a.home, "window.json")); err == nil {
		w := a.win
		if json.Unmarshal(b, &w) == nil && w.W >= 640 && w.H >= 480 && w.W < 20000 && w.H < 20000 {
			a.win = w
		}
	}
	if p, err := os.Executable(); err == nil {
		a.self = p
		if q, err := filepath.EvalSymlinks(p); err == nil {
			a.self = q
		}
	}
	a.openFolder()
	a.waiting = given(os.Args[1:], "")
	return a
}

// given keeps the real files out of a list of command line words.
func given(args []string, dir string) []string {
	var out []string
	for _, s := range args {
		if s == "" || strings.HasPrefix(s, "-") {
			continue
		}
		if !filepath.IsAbs(s) && dir != "" {
			s = filepath.Join(dir, s)
		}
		if st, err := os.Stat(s); err == nil && st.Mode().IsRegular() && st.Size() <= tooBig {
			out = append(out, s)
		}
	}
	return out
}

// Opened hands over the files that wait to be opened, once.
func (a *App) Opened() []OpenedFile {
	a.mu.Lock()
	list := a.waiting
	a.waiting = nil
	a.mu.Unlock()
	out := []OpenedFile{}
	for _, p := range list {
		if _, err := a.inFolder(filepath.Base(p)); err == nil && strings.EqualFold(filepath.Dir(p), a.folder) {
			out = append(out, OpenedFile{Name: filepath.Base(p), Mine: true})
			continue
		}
		if b, err := os.ReadFile(p); err == nil {
			out = append(out, OpenedFile{Name: filepath.Base(p), Data: base64.StdEncoding.EncodeToString(b)})
		}
	}
	return out
}

var kinds = map[string]string{".mp4": "MP4 video", ".webm": "WebM video", ".gif": "Animated GIF", ".png": "PNG picture", ".zip": "ZIP file", ".json": "Stickify project"}

func cleanName(s string) string {
	s = strings.Map(func(r rune) rune {
		if r < 32 || strings.ContainsRune(`\/:*?"<>|`, r) {
			return ' '
		}
		return r
	}, s)
	if s = strings.Trim(s, " ."); s == "" {
		return "Untitled"
	}
	if reserved.MatchString(s) {
		return "_" + s
	}
	return s
}

var reserved = regexp.MustCompile(`(?i)^(con|prn|aux|nul|com\d|lpt\d)(\.|$)`) // names Windows keeps for itself

// SaveStart asks where to save. It answers "" when the person cancels.
func (a *App) SaveStart(name string) (string, error) {
	name = cleanName(name)
	ext := strings.ToLower(filepath.Ext(name))
	o := runtime.SaveDialogOptions{Title: "Save", DefaultFilename: name}
	if st, err := os.Stat(a.win.Dir); a.win.Dir != "" && err == nil && st.IsDir() {
		o.DefaultDirectory = a.win.Dir
	}
	if k := kinds[ext]; k != "" {
		o.Filters = []runtime.FileFilter{{DisplayName: k + " (*" + ext + ")", Pattern: "*" + ext}}
	}
	path, err := runtime.SaveFileDialog(a.ctx, o)
	if err != nil || path == "" {
		return "", err
	}
	if ext != "" && !strings.EqualFold(filepath.Ext(path), ext) {
		path += ext
		if _, err := os.Stat(path); err == nil {
			yes, err := runtime.MessageDialog(a.ctx, runtime.MessageDialogOptions{Type: runtime.QuestionDialog, Title: "Save", Message: filepath.Base(path) + " already exists. Replace it?", DefaultButton: "No"})
			if err != nil || yes != "Yes" {
				return "", err
			}
		}
	}
	id, err := a.begin(path)
	if err == nil {
		a.win.Dir = filepath.Dir(path)
	}
	return id, err
}

// begin writes beside the real file first, so a failed save never harms an older one.
func (a *App) begin(path string) (string, error) {
	f, err := os.CreateTemp(filepath.Dir(path), ".stickify-*.part")
	if err != nil {
		return "", err
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	a.count++
	id := strconv.Itoa(a.count)
	a.saves[id] = &save{f, path}
	return id, nil
}

func (a *App) take(id string, done bool) *save {
	a.mu.Lock()
	defer a.mu.Unlock()
	s := a.saves[id]
	if done {
		delete(a.saves, id)
	}
	return s
}

// SaveChunk adds the next piece.
func (a *App) SaveChunk(id, data string) error {
	s := a.take(id, false)
	if s == nil {
		return errors.New("no such save")
	}
	b, err := base64.StdEncoding.DecodeString(data)
	if err == nil {
		_, err = s.f.Write(b)
	}
	return err
}

// SaveEnd puts the finished file in its place, or throws the pieces away.
func (a *App) SaveEnd(id string, ok bool) error {
	s := a.take(id, true)
	if s == nil {
		return errors.New("no such save")
	}
	err := s.f.Close()
	if ok && err == nil {
		err = move(s.f.Name(), s.path)
	}
	if !ok || err != nil {
		_ = os.Remove(s.f.Name())
	}
	return err
}

// Busy says that the page is saving before the window closes.
func (a *App) Busy() { a.busy.Store(true) }

// Leave closes the program after the page has saved its work.
func (a *App) Leave() {
	a.leaving.Store(true)
	runtime.Quit(a.ctx)
}

func (a *App) beforeClose(ctx context.Context) bool {
	if a.leaving.Load() {
		return false
	}
	a.remember(ctx)
	runtime.EventsEmit(ctx, "closing")
	time.AfterFunc(3*time.Second, func() { // the page may be stuck
		if !a.busy.Load() {
			a.Leave()
		}
	})
	time.AfterFunc(30*time.Second, a.Leave)
	return true
}

func (a *App) remember(ctx context.Context) {
	w := a.win
	w.Max = runtime.WindowIsMaximised(ctx)
	if !w.Max && !runtime.WindowIsMinimised(ctx) {
		w.W, w.H = runtime.WindowGetSize(ctx)
	}
	if b, err := json.Marshal(w); err == nil {
		_ = os.WriteFile(filepath.Join(a.home, "window.json"), b, 0o644)
	}
}

func (a *App) second(d options.SecondInstanceData) {
	a.mu.Lock()
	a.waiting = append(a.waiting, given(d.Args, d.WorkingDirectory)...)
	a.mu.Unlock()
	runtime.WindowUnminimise(a.ctx)
	runtime.Show(a.ctx)
	runtime.EventsEmit(a.ctx, "files")
}

// writeDown keeps errors in log.txt, because a window has nowhere else to show them.
func (a *App) writeDown() {
	p := filepath.Join(a.home, "log.txt")
	if st, err := os.Stat(p); err == nil && st.Size() > 256<<10 {
		_ = os.Remove(p)
	}
	f, err := os.OpenFile(p, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return
	}
	os.Stdout, os.Stderr = f, f
	log.SetOutput(f)
	_ = debug.SetCrashOutput(f, debug.CrashOptions{})
}

func main() {
	a := newApp()
	a.writeDown()
	if a.beforeWindow() {
		return
	}
	state := options.Normal
	if a.win.Max {
		state = options.Maximised
	}
	m := windows.DefaultMessages()
	m.InstallationRequired = "Stickify needs WebView2, a free part of Windows made by Microsoft that is missing here. Press OK to get it from Microsoft. This can take a few minutes."
	m.UpdateRequired = "Stickify needs a newer WebView2, a free part of Windows made by Microsoft. Press OK to get it from Microsoft. This can take a few minutes."
	err := wails.Run(&options.App{
		Title: "Stickify", Width: a.win.W, Height: a.win.H, MinWidth: 640, MinHeight: 480, WindowStartState: state,
		AssetServer:        &assetserver.Options{Assets: assets, Handler: reader{a}},
		BackgroundColour:   &options.RGBA{R: 35, G: 47, B: 54, A: 255},
		OnStartup:          func(ctx context.Context) { a.ctx = ctx },
		OnBeforeClose:      a.beforeClose,
		SingleInstanceLock: &options.SingleInstanceLock{UniqueId: "stickify-animator-5d1c", OnSecondInstanceLaunch: a.second},
		Bind:               []interface{}{a},
		Windows: &windows.Options{
			WebviewUserDataPath: filepath.Join(a.home, "Data"), WebviewBrowserPath: os.Getenv("STICKIFY_WEBVIEW2"),
			Theme: windows.SystemDefault, Messages: m, DisablePinchZoom: true, WindowClassName: "Stickify",
		},
	})
	if err != nil {
		_ = os.WriteFile(filepath.Join(a.home, "error.txt"), []byte(err.Error()), 0o644)
		os.Exit(1)
	}
	a.afterWindow()
}
