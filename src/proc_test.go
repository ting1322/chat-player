package cplayer

import (
	"html"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestEmbeddedChatText(t *testing.T) {
	video := filepath.Join(t.TempDir(), "sample.webm")
	opt := NewOption()
	opt.NoDownloadPic = true
	opt.ChatJson = video + ".json"
	line := `{"text":"</pre><b>&amp; {{javascript1}}</b>"}`
	for name, text := range map[string]string{video: "", opt.ChatJson: line} {
		if err := os.WriteFile(name, []byte(text), 0600); err != nil {
			t.Fatal(err)
		}
	}
	if err := ProcessVideo(opt, video); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(video + ".htm")
	if err != nil {
		t.Fatal(err)
	}
	_, rest, _ := strings.Cut(string(data), `<pre id="live-chat-json-text">`)
	embedded, _, found := strings.Cut(rest, "</pre>")
	if !found || html.UnescapeString(strings.TrimSpace(embedded)) != line {
		t.Fatal("chat text changed after HTML embedding")
	}
}
