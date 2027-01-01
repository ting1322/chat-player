package cplayer

import (
	"bytes"
	"encoding/json"
	"image"
	"image/png"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
)

func testPNG(t *testing.T) []byte {
	t.Helper()
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestHttpImgDownloaderFailuresCanRetry(t *testing.T) {
	pngData := testPNG(t)
	for _, tc := range []struct {
		name   string
		status int
		body   []byte
	}{
		{"not found", http.StatusNotFound, []byte("<html>not found</html>")},
		{"partial content", http.StatusPartialContent, pngData},
		{"HTML with success status", http.StatusOK, []byte("<html>unavailable</html>")},
		{"empty", http.StatusOK, nil},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var requests atomic.Int32
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if requests.Add(1) == 1 {
					w.WriteHeader(tc.status)
					_, _ = w.Write(tc.body)
					return
				}
				_, _ = w.Write(pngData)
			}))
			defer server.Close()
			dir := t.TempDir()
			path := filepath.Join(dir, "emoji.png")
			down := &HttpImgDownloader{}
			if got := down.Download(path, server.URL); got != server.URL {
				t.Fatalf("failed download returned %q instead of original URL", got)
			}
			files, err := os.ReadDir(dir)
			if err != nil || len(files) != 0 {
				t.Fatalf("failed download left cache files: %v, %v", files, err)
			}

			// Retry the same URL after the server becomes available.
			if got := down.Download(path, server.URL); got != path {
				t.Fatalf("retry returned %q, want %q", got, path)
			}
			got, err := os.ReadFile(path)
			if err != nil || !bytes.Equal(got, pngData) {
				t.Fatalf("retry did not save exact image: %v", err)
			}
		})
	}
}

func TestHttpImgDownloaderSVGAndCache(t *testing.T) {
	data := []byte(`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1"/></svg>`)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write(data)
	}))
	dir := t.TempDir()
	path := filepath.Join(dir, "images", "emoji.png")
	svgPath := filepath.Join(dir, "images", "emoji.svg")
	down := &HttpImgDownloader{}
	if got := down.Download(path, server.URL); got != svgPath {
		t.Errorf("SVG filename = %q, want %q", got, svgPath)
	}
	server.Close()
	// A saved asset must remain accessible after the original server is gone.
	if got := down.Download(path, server.URL); got != svgPath {
		t.Fatalf("offline cache returned %q", got)
	}
	got, err := os.ReadFile(svgPath)
	if err != nil || !bytes.Equal(got, data) {
		t.Fatalf("offline SVG contents incorrect: %v", err)
	}
}

func TestHttpImgDownloaderWriteFailureLeavesNoTempFile(t *testing.T) {
	pngData := testPNG(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write(pngData)
	}))
	defer server.Close()
	dir := t.TempDir()
	path := filepath.Join(dir, "emoji.png")
	// Force the final rename to fail without needing special permissions.
	if err := os.Mkdir(path, 0700); err != nil {
		t.Fatal(err)
	}
	down := &HttpImgDownloader{}
	if got := down.Download(path, server.URL); got != server.URL {
		t.Fatalf("write failure returned %q", got)
	}
	files, err := os.ReadDir(dir)
	if err != nil || len(files) != 1 || !files[0].IsDir() {
		t.Fatalf("write failure left temporary files: %v, %v", files, err)
	}
}

func TestPreprocessJsonPreservesFailedImageURLs(t *testing.T) {
	pngData := testPNG(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/missing" {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write(pngData)
	}))
	defer server.Close()

	// Synthetic replay: one member badge and one missing emoji.
	line := `{"replayChatItemAction":{"actions":[{"addChatItemAction":{"item":{"liveChatTextMessageRenderer":{"authorBadges":[{"liveChatAuthorBadgeRenderer":{"customThumbnail":{"thumbnails":[{"url":"` + server.URL + `/badge"}]}}}],"message":{"runs":[{"emoji":{"image":{"thumbnails":[{"url":"` + server.URL + `/missing"}]}}}]}}}}}],"videoOffsetTimeMsec":"1000"}}`
	dir := t.TempDir()
	got, err := preprocessJson(NewOption(), &HttpImgDownloader{}, line, dir)
	if err != nil || !json.Valid([]byte(got)) {
		t.Fatalf("preprocessJson returned invalid JSON: %v", err)
	}
	if !strings.Contains(got, `"url":"`+server.URL+`/missing"`) {
		t.Fatalf("missing image URL lost: %s", got)
	}
	badge := hashUrlFilename(server.URL + "/badge")
	if !strings.Contains(got, `"url":"`+filepath.ToSlash(badge)+`"`) {
		t.Fatalf("saved badge was not referenced locally: %s", got)
	}
	data, err := os.ReadFile(filepath.Join(dir, badge))
	if err != nil || !bytes.Equal(data, pngData) {
		t.Fatalf("badge unavailable on disk: %v", err)
	}
}
