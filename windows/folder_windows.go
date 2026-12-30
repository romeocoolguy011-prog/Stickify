package main

import (
	"errors"
	"os"
	"os/exec"
	"syscall"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

func documents() string {
	d, err := windows.KnownFolderPath(windows.FOLDERID_Documents, 0)
	if err != nil {
		return ""
	}
	return d
}

func showFolder(dir, file string) error {
	line := `explorer.exe "` + dir + `"`
	if file != "" {
		line = `explorer.exe /select,"` + file + `"`
	}
	exe := `explorer.exe`
	if w := os.Getenv("SystemRoot"); w != "" {
		exe = w + `\explorer.exe`
	}
	c := exec.Command(exe)
	c.SysProcAttr = &syscall.SysProcAttr{CmdLine: line}
	if err := c.Start(); err != nil {
		return err
	}
	go func() { _ = c.Wait() }()
	return nil
}

type fileOp struct {
	hwnd     uintptr
	what     uint32
	from, to *uint16
	flags    uint16
	aborted  int32
	names    uintptr
	title    *uint16
}

var shFileOperation = windows.NewLazySystemDLL("shell32.dll").NewProc("SHFileOperationW")

// recycle moves one file to the Recycle Bin.
func recycle(path string) error {
	from, err := windows.UTF16FromString(path)
	if err != nil {
		return err
	}
	from = append(from, 0)                                                  // the list of files ends with an extra zero
	op := fileOp{what: 3, from: &from[0], flags: 0x40 | 0x10 | 0x4 | 0x400} // delete: with undo, no questions, silent, no error box
	if r, _, _ := shFileOperation.Call(uintptr(unsafe.Pointer(&op))); r != 0 || op.aborted != 0 {
		return errors.New("Windows could not delete the file")
	}
	return nil
}

func hide(path string, on bool) {
	as := uint32(windows.FILE_ATTRIBUTE_NORMAL)
	if on {
		as = windows.FILE_ATTRIBUTE_HIDDEN
	}
	if p, err := windows.UTF16PtrFromString(path); err == nil {
		_ = windows.SetFileAttributes(p, as)
	}
}

// waitFor waits until another program has ended.
func waitFor(id int, most time.Duration) {
	h, err := windows.OpenProcess(windows.SYNCHRONIZE, false, uint32(id))
	if err != nil {
		return
	}
	defer windows.CloseHandle(h)
	_, _ = windows.WaitForSingleObject(h, uint32(most.Milliseconds()))
}

// onlyOne holds a file open for as long as the program runs. A second Stickify cannot open it.
func onlyOne(path string) bool {
	p, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return false
	}
	_, err = windows.CreateFile(p, windows.GENERIC_WRITE, 0, nil, windows.OPEN_ALWAYS, windows.FILE_ATTRIBUTE_NORMAL, 0)
	return err == nil
}
