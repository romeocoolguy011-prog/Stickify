// The projects folder: every project is a real file in Documents\Stickify\Projects.
package main

import (
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const projectExt = ".stickify.json"

// Project is one file in the folder. T is its small picture, N its number of frames.
type Project struct {
	File  string `json:"file"`
	Name  string `json:"name"`
	At    int64  `json:"at"`
	N     int    `json:"n"`
	T     string `json:"t"`
	Known bool   `json:"known"` // false: the picture is missing or older than the file
}

type note struct {
	Name     string
	N        int
	T        string
	Size, At int64
}

// openFolder finds a folder that can be written to: Documents, or else beside the settings.
func (a *App) openFolder() {
	list := []string{filepath.Join(a.home, "Projects")}
	if d := documents(); d != "" {
		list = append([]string{filepath.Join(d, "Stickify", "Projects")}, list...)
	}
	for _, d := range list {
		a.folder = d
		if os.MkdirAll(d, 0o755) != nil {
			continue
		}
		f, err := os.CreateTemp(d, ".stickify-*.part")
		if err != nil {
			continue
		}
		f.Close()
		os.Remove(f.Name())
		break
	}
	_ = os.MkdirAll(filepath.Join(a.home, "Pictures"), 0o755)
	old, _ := filepath.Glob(filepath.Join(a.folder, ".stickify-*.part"))
	for _, p := range old { // left behind if the computer went off during a save
		if st, err := os.Stat(p); err == nil && time.Since(st.ModTime()) > time.Hour {
			_ = os.Remove(p)
		}
	}
}

// inFolder turns a file name from the page into a path, and accepts nothing outside the folder.
func (a *App) inFolder(file string) (string, error) {
	if file == "" || file != filepath.Base(file) || strings.ContainsAny(file, `/\:`) || strings.HasPrefix(file, ".") || !strings.EqualFold(filepath.Ext(file), ".json") {
		return "", errors.New("not a project file")
	}
	return filepath.Join(a.folder, file), nil
}

func stem(file string) string {
	if n := len(file) - len(projectExt); n > 0 && strings.EqualFold(file[n:], projectExt) {
		return file[:n]
	}
	return strings.TrimSuffix(file, filepath.Ext(file))
}

var numbered = regexp.MustCompile(` \(\d+\)$`)

// fits tells whether a file is named after this project: "Kick" is in Kick or in Kick (2).
func fits(file, name string) bool {
	s, n := stem(file), projectName(name)
	return strings.EqualFold(s, n) || strings.EqualFold(numbered.ReplaceAllString(s, ""), n)
}

func projectName(name string) string {
	if r := []rune(cleanName(name)); len(r) > 80 {
		return strings.Trim(string(r[:80]), " .")
	}
	return cleanName(name)
}

func (a *App) notePath(file string) string {
	h := sha1.Sum([]byte(strings.ToLower(file)))
	return filepath.Join(a.home, "Pictures", hex.EncodeToString(h[:])+".json")
}

func (a *App) writeNote(file, name string, n int, t string) {
	st, err := os.Stat(filepath.Join(a.folder, file))
	if err != nil {
		return
	}
	if b, err := json.Marshal(note{name, n, t, st.Size(), st.ModTime().UnixMilli()}); err == nil {
		_ = os.WriteFile(a.notePath(file), b, 0o644)
	}
}

// Projects lists the folder.
func (a *App) Projects() ([]Project, error) {
	dir, err := os.ReadDir(a.folder)
	if err != nil && !os.IsNotExist(err) {
		return nil, err
	}
	out := []Project{}
	for _, e := range dir {
		if _, err := a.inFolder(e.Name()); err != nil || e.IsDir() {
			continue
		}
		st, err := e.Info()
		if err != nil || !st.Mode().IsRegular() || st.Size() > tooBig {
			continue
		}
		p := Project{File: e.Name(), Name: stem(e.Name()), At: st.ModTime().UnixMilli()}
		var q note
		if b, err := os.ReadFile(a.notePath(p.File)); err == nil && json.Unmarshal(b, &q) == nil {
			p.N, p.T, p.Known = q.N, q.T, q.Size == st.Size() && q.At == p.At
			if fits(p.File, q.Name) {
				p.Name = q.Name
			}
		}
		out = append(out, p)
	}
	return out, nil
}

// ProjectFolder is where the projects are.
func (a *App) ProjectFolder() string { return a.folder }

// ProjectName is what to call a project that was read from a file: a file renamed by hand wins.
func (a *App) ProjectName(file, name string) string {
	if name != "" && fits(file, name) {
		return name
	}
	return stem(file)
}

// ProjectStart begins writing a project. SaveChunk adds to it, ProjectEnd finishes it and SaveEnd gives it up.
func (a *App) ProjectStart() (string, error) {
	if err := os.MkdirAll(a.folder, 0o755); err != nil {
		return "", err
	}
	return a.begin(filepath.Join(a.folder, "project"))
}

// ProjectEnd puts a project in the folder and answers with its file name. file is where it was before, or "".
func (a *App) ProjectEnd(id, file, name string, n int, t string, at int64) (string, error) {
	s := a.take(id, true)
	if s == nil {
		return "", errors.New("no such save")
	}
	tmp := s.f.Name()
	err := s.f.Sync()
	if e := s.f.Close(); err == nil {
		err = e
	}
	if err != nil {
		_ = os.Remove(tmp)
		return "", err
	}
	a.files.Lock()
	defer a.files.Unlock()
	was, bad := a.inFolder(file)
	target := file
	if bad != nil || !fits(file, name) {
		target = a.free(projectName(name))
	}
	path := filepath.Join(a.folder, target)
	if at > 0 && time.Since(time.UnixMilli(at)) > time.Minute { // a project moved here keeps its date
		_ = os.Chtimes(tmp, time.UnixMilli(at), time.UnixMilli(at))
	}
	if err = move(tmp, path); err != nil {
		_ = os.Remove(tmp)
		return "", err
	}
	a.writeNote(target, name, n, t)
	if bad == nil && target != file { // the project has a new name, and so has its file
		_ = os.Remove(was)
		_ = os.Remove(a.notePath(file))
	}
	return target, nil
}

func (a *App) free(name string) string {
	for i := 1; ; i++ {
		f := name + projectExt
		if i > 1 {
			f = name + " (" + strconv.Itoa(i) + ")" + projectExt
		}
		if _, err := os.Lstat(filepath.Join(a.folder, f)); os.IsNotExist(err) || i > 9999 {
			return f
		}
	}
}

// move replaces a file. Backup programs can hold a file for a moment, so it tries again.
func move(from, to string) (err error) {
	for i := 0; i < 12; i++ {
		if err = os.Rename(from, to); err == nil {
			return nil
		}
		time.Sleep(100 * time.Millisecond)
	}
	return err
}

// ProjectNote keeps the picture of a project that came into the folder from elsewhere.
func (a *App) ProjectNote(file, name string, n int, t string) {
	if _, err := a.inFolder(file); err == nil {
		a.writeNote(file, name, n, t)
	}
}

// ProjectDelete moves a project to the Recycle Bin.
func (a *App) ProjectDelete(file string) error {
	p, err := a.inFolder(file)
	if err != nil {
		return err
	}
	a.files.Lock()
	defer a.files.Unlock()
	if err = recycle(p); err == nil {
		_ = os.Remove(a.notePath(file))
	}
	return err
}

// ProjectShow opens the folder, with this project selected if there is one.
func (a *App) ProjectShow(file string) error {
	if err := os.MkdirAll(a.folder, 0o755); err != nil {
		return err
	}
	p, err := a.inFolder(file)
	if err == nil {
		_, err = os.Stat(p)
	}
	if err != nil {
		p = ""
	}
	return showFolder(a.folder, p)
}

// reader gives the page the contents of one project: /projects/<file name>.
type reader struct{ a *App }

func (q reader) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	name, ok := strings.CutPrefix(r.URL.EscapedPath(), "/projects/")
	file, err := url.PathUnescape(name)
	if r.Method != http.MethodGet || !ok || err != nil {
		http.NotFound(w, r)
		return
	}
	p, err := q.a.inFolder(file)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	b, err := os.ReadFile(p)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_, _ = w.Write(b)
}
