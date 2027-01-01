package cplayer

import (
	"encoding/xml"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

type ImgDownloader interface {
	Download(localPath, url string) string
}

type HttpImgDownloader struct{}

func (me *HttpImgDownloader) Download(localPath, url string) string {
	if filename, exist := IsLocalFileExist(localPath); exist {
		return filename
	}
	if strings.HasPrefix(url, "//") {
		url = "https:" + url
	}
	if err := os.MkdirAll(filepath.Dir(localPath), os.ModePerm); err != nil {
		log.Printf("download emoji failed (%s): %v", url, err)
		return url
	}

	client := http.Client{
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			req.URL.Opaque = req.URL.Path
			return nil
		},
	}
	resp, err := client.Get(url)
	if err != nil {
		log.Println("靠北，下載表情符號失敗了: " + url)
		return url
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		log.Printf("download emoji failed (%s): HTTP %d", url, resp.StatusCode)
		return url
	}
	data, err := io.ReadAll(resp.Body)
	if err != nil {
		log.Printf("download emoji failed (%s): %v", url, err)
		return url
	}
	ext := imageExtension(data)
	if ext == "" {
		log.Printf("download emoji failed (%s): response is not a supported image", url)
		return url
	}
	localPath = fileNameWithoutExt(localPath) + ext
	if err := writeImageAtomically(localPath, data); err != nil {
		log.Printf("download emoji failed (%s): %v", url, err)
		return url
	}
	log.Println("download emoji: " + url)
	log.Println("save to: " + localPath)
	return localPath
}

// SVG is XML, so http.DetectContentType cannot reliably identify it.
func imageExtension(data []byte) string {
	contentType := http.DetectContentType(data)
	switch contentType {
	case "image/webp", "image/jpeg", "image/gif", "image/bmp", "image/png":
		return GetExtension(contentType)
	}
	var svg struct {
		XMLName xml.Name `xml:"svg"`
	}
	if xml.Unmarshal(data, &svg) == nil {
		return ".svg"
	}
	return ""
}

// Only expose the cache filename after the complete file has been written.
func writeImageAtomically(path string, data []byte) error {
	file, err := os.CreateTemp(filepath.Dir(path), ".emoji-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	if _, err := file.Write(data); err != nil {
		file.Close()
		return err
	}
	if err := file.Close(); err != nil {
		return err
	}
	return os.Rename(file.Name(), path)
}

func GetExtension(contentType string) string {
	switch contentType {
	case "image/webp":
		return ".webp"
	case "image/jpeg":
		return ".jpg"
	case "image/gif":
		return ".gif"
	case "image/bmp":
		return ".bmp"
	case "image/png":
		return ".png"
	default:
		return ".png"
	}
}

func isCachedImage(path string) bool {
	info, err := os.Stat(path)
	return err == nil && info.Mode().IsRegular() && info.Size() > 0
}

func IsLocalFileExist(localPath string) (filename string, exist bool) {
	if isCachedImage(localPath) {
		return localPath, true
	}
	p := fileNameWithoutExt(localPath) + ".webp"
	if isCachedImage(p) {
		return p, true
	}
	p = fileNameWithoutExt(localPath) + ".svg"
	if isCachedImage(p) {
		return p, true
	}
	p = fileNameWithoutExt(localPath) + ".jpg"
	if isCachedImage(p) {
		return p, true
	}
	p = fileNameWithoutExt(localPath) + ".gif"
	if isCachedImage(p) {
		return p, true
	}
	p = fileNameWithoutExt(localPath) + ".bmp"
	if isCachedImage(p) {
		return p, true
	}
	p = fileNameWithoutExt(localPath) + ".png"
	if isCachedImage(p) {
		return p, true
	}
	return localPath, false
}
