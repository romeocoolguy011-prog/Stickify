//go:build !windows

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
)

func documents() string {
	h, err := os.UserHomeDir()
	if err != nil {
		return ""
	}
	return filepath.Join(h, "Documents")
}

func showFolder(dir, _ string) error { return exec.Command("xdg-open", dir).Start() }

func recycle(path string) error { return os.Remove(path) }

func hide(string, bool) {}

func waitFor(int, time.Duration) {}

func onlyOne(path string) bool {
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY, 0o644)
	if err != nil {
		return false
	}
	if syscall.Flock(int(f.Fd()), syscall.LOCK_EX|syscall.LOCK_NB) != nil {
		f.Close()
		return false
	}
	held = append(held, f)
	return true
}

var held []*os.File
