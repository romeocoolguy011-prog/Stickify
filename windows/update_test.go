package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func pack(name, body string) []byte {
	var b bytes.Buffer
	z := zip.NewWriter(&b)
	w, _ := z.Create("Licenses.txt")
	w.Write([]byte("text"))
	w, _ = z.Create(name)
	w.Write([]byte(body))
	z.Close()
	return b.Bytes()
}

// setup gives an app that thinks it is 1.0.0, in a folder that is not the one for passing files.
func setup(t *testing.T) (*App, *http.ServeMux) {
	t.Helper()
	base, err := os.MkdirTemp(".", "try-")
	if err != nil {
		t.Fatal(err)
	}
	base, _ = filepath.Abs(base)
	t.Cleanup(func() { os.RemoveAll(base) })
	version = "1.0.0"
	a := &App{home: filepath.Join(base, "home"), self: filepath.Join(base, "My Apps", "Stickify é.exe")}
	os.MkdirAll(a.up(""), 0o755)
	os.MkdirAll(filepath.Dir(a.self), 0o755)
	os.WriteFile(a.self, []byte("MZ old"), 0o755)
	m := http.NewServeMux()
	s := httptest.NewServer(m)
	t.Cleanup(s.Close)
	updateSite = s.URL + "/"
	return a, m
}

func offer(m *http.ServeMux, v string, sent, told []byte) {
	h := sha256.Sum256(told)
	b, _ := json.Marshal(release{v, "Stickify-" + v + ".zip", int64(len(told)), hex.EncodeToString(h[:]), "New things"})
	m.HandleFunc("/latest.json", func(w http.ResponseWriter, _ *http.Request) { w.Write(b) })
	m.HandleFunc("/Stickify-"+v+".zip", func(w http.ResponseWriter, _ *http.Request) { w.Write(sent) })
}

func is(t *testing.T, path, want string) {
	t.Helper()
	b, err := os.ReadFile(path)
	if want == "" && err == nil {
		t.Errorf("%s should be gone", filepath.Base(path))
	}
	if want != "" && string(b) != want {
		t.Errorf("%s holds %q, not %q (%v)", filepath.Base(path), b, want, err)
	}
}

func TestNewer(t *testing.T) {
	for _, q := range []struct {
		a, b string
		want bool
	}{{"1.0.1", "1.0.0", true}, {"1.10.0", "1.9.9", true}, {"2.0.0", "10.0.0", false}, {"1.0.0", "1.0.0", false}, {"1.0", "0.9.0", false}, {"1.0.0-x", "0.9.0", false}, {"", "", false}} {
		if newer(q.a, q.b) != q.want {
			t.Errorf("newer(%s, %s)", q.a, q.b)
		}
	}
}

func TestUpdate(t *testing.T) {
	a, m := setup(t)
	p := pack("Stickify.exe", "MZ new")
	offer(m, "1.1.0", p, p)
	for i := 0; i < 2; i++ { // the second time it is there already
		if q := a.CheckUpdate(); q.State != "ready" || q.New != "1.1.0" || q.Notes != "New things" {
			t.Fatalf("%+v", q)
		}
	}
	is(t, a.self, "MZ old")
	if !a.swap() {
		t.Fatal("no swap")
	}
	is(t, a.self, "MZ new")
	is(t, a.up("old.exe"), "MZ old")
	is(t, a.up("ready.exe"), "")
	if l, _ := os.ReadDir(filepath.Dir(a.self)); len(l) != 1 {
		t.Error("something was left beside the program", l)
	}
	version = "1.1.0"
	if q := a.CheckUpdate(); q.State != "none" {
		t.Errorf("%+v", q)
	}
	if q := a.Opens(); q.New != "1.1.0" || q.Notes != "New things" {
		t.Errorf("%+v", q)
	}
	if q := a.Opens(); q.New != "" {
		t.Errorf("told twice %+v", q)
	}
	if a.beforeWindow() {
		t.Error("should just open")
	}
	is(t, a.up("old.exe"), "")
	is(t, a.up("swapped.json"), "")
	is(t, a.self, "MZ new")
}

func TestBadDownloads(t *testing.T) {
	good := pack("Stickify.exe", "MZ new")
	bent := append([]byte{}, good...)
	bent[len(bent)/2] ^= 1
	for name, q := range map[string][2][]byte{"cut short": {good[:len(good)-9], good}, "changed": {bent, good}, "longer": {append(append([]byte{}, good...), 1), good}, "no program inside": {pack("Other.exe", "MZ"), pack("Other.exe", "MZ")}, "not a program": {pack("Stickify.exe", "<html>"), pack("Stickify.exe", "<html>")}, "not a ZIP": {[]byte("hello"), []byte("hello")}, "outside its folder": {pack("../Stickify.exe", "MZ"), pack("../Stickify.exe", "MZ")}} {
		t.Run(name, func(t *testing.T) {
			a, m := setup(t)
			offer(m, "1.1.0", q[0], q[1])
			if r := a.CheckUpdate(); r.State != "offline" {
				t.Errorf("%+v", r)
			}
			if a.swap() {
				t.Error("used it")
			}
			is(t, a.self, "MZ old")
			is(t, a.up("ready.json"), "")
			is(t, a.up("new.zip.part"), "")
		})
	}
}

func TestBadNews(t *testing.T) {
	for name, s := range map[string]string{"empty": "", "a page": "<html>", "a path": `{"version":"1.1.0","file":"../x.zip","size":5,"sha256":"` + hex.EncodeToString(make([]byte, 32)) + `"}`, "no sum": `{"version":"1.1.0","file":"x.zip","size":5}`, "huge": `{"version":"1.1.0","file":"x.zip","size":999999999999,"sha256":"` + hex.EncodeToString(make([]byte, 32)) + `"}`} {
		t.Run(name, func(t *testing.T) {
			a, m := setup(t)
			m.HandleFunc("/latest.json", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte(s)) })
			if r := a.CheckUpdate(); r.State != "offline" {
				t.Errorf("%+v", r)
			}
		})
	}
	a, m := setup(t)
	p := pack("Stickify.exe", "MZ new")
	offer(m, "1.1.0", p, p)
	other := updateSite
	m2 := http.NewServeMux()
	m2.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, other+r.URL.Path[1:], 302) })
	s := httptest.NewServer(m2)
	defer s.Close()
	updateSite = s.URL + "/"
	if r := a.CheckUpdate(); r.State != "offline" {
		t.Errorf("followed a redirect %+v", r)
	}
	updateSite = "http://127.0.0.1:1/"
	if r := a.CheckUpdate(); r.State != "offline" {
		t.Errorf("%+v", r)
	}
}

func TestOlderOrSkipped(t *testing.T) {
	a, m := setup(t)
	p := pack("Stickify.exe", "MZ new")
	offer(m, "0.9.0", p, p)
	if r := a.CheckUpdate(); r.State != "none" {
		t.Errorf("%+v", r)
	}
	a, m = setup(t)
	offer(m, "1.1.0", p, p)
	os.WriteFile(a.up("skip.txt"), []byte("1.1.0"), 0o644)
	if r := a.CheckUpdate(); r.State != "none" {
		t.Errorf("%+v", r)
	}
}

func TestInsideZip(t *testing.T) {
	a, m := setup(t)
	p := pack("Stickify.exe", "MZ new")
	offer(m, "1.1.0", p, p)
	a.self = filepath.Join(t.TempDir(), "Stickify.exe")
	os.WriteFile(a.self, []byte("MZ old"), 0o755)
	if r := a.CheckUpdate(); r.State != "temp" || r.New != "1.1.0" {
		t.Errorf("%+v", r)
	}
	is(t, a.up("ready.exe"), "")
}

func TestReadyChanged(t *testing.T) { // somebody changed the waiting program: it is not used
	a, m := setup(t)
	p := pack("Stickify.exe", "MZ new")
	offer(m, "1.1.0", p, p)
	a.CheckUpdate()
	os.WriteFile(a.up("ready.exe"), []byte("MZ bad"), 0o644)
	if a.swap() {
		t.Error("used it")
	}
	is(t, a.self, "MZ old")
	if r := a.CheckUpdate(); r.State != "ready" || !a.swap() {
		t.Errorf("%+v", r)
	}
	is(t, a.self, "MZ new")
}

func TestReplacedByHand(t *testing.T) {
	a, _ := setup(t)
	os.WriteFile(a.up("old.exe"), []byte("MZ older"), 0o644)
	writeNote(a.up("swapped.json"), swapNote{Version: "0.9.0", Old: a.up("old.exe"), Tries: 3})
	if a.beforeWindow() {
		t.Error("should just open")
	}
	is(t, a.self, "MZ old")
	is(t, a.up("old.exe"), "")
	is(t, a.up("swapped.json"), "")
}

func TestGoBack(t *testing.T) {
	for name, far := range map[string]bool{"same drive": false, "other drive": true} {
		t.Run(name, func(t *testing.T) {
			a, m := setup(t)
			if far { // nothing can be renamed to these places, as with another drive
				for _, n := range []string{"old.exe", "failed.exe"} {
					os.MkdirAll(filepath.Join(a.up(n), "full"), 0o755)
				}
			}
			p := pack("Stickify.exe", "MZ broken")
			offer(m, "1.1.0", p, p)
			if q := a.CheckUpdate(); q.State != "ready" || !a.swap() {
				t.Fatalf("%+v", q)
			}
			is(t, a.self, "MZ broken")
			version = "1.1.0"
			if a.beforeWindow() { // a start without a page
				t.Fatal("should just open")
			}
			var s swapNote
			readNote(a.up("swapped.json"), &s)
			if s.Tries != 1 || s.Version != "1.1.0" {
				t.Errorf("%+v", s)
			}
			if !a.goBack(s.Old) {
				t.Fatal("did not go back")
			}
			is(t, a.self, "MZ old")
		})
	}
	a, _ := setup(t)
	if a.goBack(a.up("old.exe")) {
		t.Error("went back to nothing")
	}
	is(t, a.self, "MZ old")
}
