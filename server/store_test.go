package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

// Zwei Tabs speichern dasselbe Projekt gleichzeitig: hinterher muss genau
// einer der Grundrisse vollstaendig in der Datei stehen, nie ein Gemisch.
func TestGleichzeitigesSpeichernBleibtGanz(t *testing.T) {
	dir := t.TempDir()
	st, err := NewStore(dir)
	if err != nil {
		t.Fatal(err)
	}
	plan := func(n int) json.RawMessage {
		fuell := strings.Repeat(fmt.Sprintf("%d", n%10), 200000)
		return json.RawMessage(fmt.Sprintf(`{"name":"P%d","levels":[{"walls":[]}],"fuell":%q}`, n, fuell))
	}
	meta, err := st.Create("Test", "konto", plan(0))
	if err != nil {
		t.Fatal(err)
	}
	var wg sync.WaitGroup
	fehler := make(chan error, 16)
	for i := 1; i <= 16; i++ {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			if _, err := st.Save(meta.ID, "", plan(n)); err != nil {
				fehler <- err
			}
		}(i)
	}
	wg.Wait()
	close(fehler)
	for err := range fehler {
		t.Errorf("Speichern: %v", err)
	}
	raw, err := st.Plan(meta.ID)
	if err != nil {
		t.Fatal(err)
	}
	var probe map[string]any
	if err := json.Unmarshal(raw, &probe); err != nil {
		t.Fatalf("Grundriss nach gleichzeitigem Speichern kaputt: %v", err)
	}
	reste, _ := filepath.Glob(filepath.Join(dir, "projects", "*.tmp"))
	if len(reste) > 0 {
		t.Errorf("temporaere Dateien liegen geblieben: %v", reste)
	}
}

func TestPrivateDateiBleibtPrivat(t *testing.T) {
	pfad := filepath.Join(t.TempDir(), "konten.json")
	if err := writePrivate(pfad, []byte("[]")); err != nil {
		t.Fatal(err)
	}
	info, err := os.Stat(pfad)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode().Perm() != 0o600 {
		t.Errorf("Rechte %v, will 0600", info.Mode().Perm())
	}
}
