[English](README.md) | 繁體中文 | [版本紀錄](CHANGELOG.md)

# Chat Player

[下載 Windows x86-64 版](https://github.com/ting1322/chat-player/releases/latest/download/chatplayer-windows-x86-64.zip)

這個專案可以同步播放影片和 yt-dlp 下載的聊天室紀錄檔（`XXX.live_chat.json`）。

另外有好心人做了GUI以及其他改善 [神ノもの的repo](https://github.com/kaminomono/chat-player-gui)

## 功能

- 產生可直接用瀏覽器開啟的 `.htm` 檔案，無須架設 HTTP Server。
  - 請自行準備 MP4 或 WebM 影片。
  - 聊天室紀錄會嵌入 HTML，貼圖預設會下載到 `images/` 目錄。
  - 離線播放時，請保留影片、`.htm` 檔案和 `images/` 目錄的相對位置。
- 滑鼠拉動影片時間軸時，同步捲動聊天室。
- 點聊天室的紀錄的時間，把影片跳到指定時間。
- 時間軸 (特定格式.txt)

## 使用方式

1. 你要先學會用 [yt-dlp](https://github.com/yt-dlp/yt-dlp) ，抓影片加上參數抓聊天室 json 檔案
   ```
   --write-subs --sub-langs live_chat
   ```
2. 把程式放在影片旁邊，然後執行它。
   如果有檔案
   ```
   D:\vtuber\maisaki-berry\2022-04-07-メン限\2022-04-07.mp4
   D:\vtuber\maisaki-berry\2022-04-07-メン限\2022-04-07.live_chat.json
   ```
   就把 `chatplayer.exe` 放在 `D:\vtuber\maisaki-berry\2022-04-07-メン限\` 目錄下執行。
3. 用 Firefox 開啟產生的 `2022-04-07.mp4.htm`。JavaScript 和 CSS 預設會嵌入 HTML，只有指定 `-split-res` 才會另外輸出。

### 命令列選項

```
chatplayer [options] [file or directory]

option:
  -chat-json string
        live chat json file (download by yt-dlp)
  -force-dark
        強制使用黑色背景(預設是依照瀏覽器自動判斷)
  -no-download-pic
        不要把聊天室貼圖抓下來 (每次開網頁使用youtube檔案)
  -offset int
        time offset for live chat (second)
  -out-dir string
        指定輸出目錄，預設輸出到影片旁邊（另有指定 -output 時依其路徑）
  -output string
        輸出檔案路徑，預設在影片完整檔名後加上 .htm
  -set-list string
        目前指定的檔名不會生效，請使用與影片同名的 .txt 檔案
  -split-res
        分離 JavaScript 和 CSS 檔案，預設嵌入 HTML
  -version
        顯示版本並結束
```

以 `XXX.mp4` 為例，程式預設會在影片所在目錄讀取 `XXX.live_chat.json`，並在同一目錄產生 `XXX.mp4.htm`。

## 從原始碼建置

大多數人可以直接從 [Releases](https://github.com/ting1322/chat-player/releases/latest) 下載 Windows 或 Linux 的 x86-64 執行檔。
使用 macOS 或 ARM 裝置時，可能需要自行編譯。

以下以 Linux x86-64 為例，請先安裝 Go 1.24、Node.js v24.13.1、npm、Git 和 zip。

```sh
git clone https://github.com/ting1322/chat-player.git
cd chat-player
bash build.sh
```

建置完成後，專案根目錄會有 Linux 版的 `chatplayer` 和 Windows 版的 `chatplayer.exe`。

### 修改 HTML 裡的 JavaScript

* TypeScript 原始碼放在 `ts/` 目錄。第一次建置前，請在專案根目錄執行 `npm install`。
* 修改完請執行 `npm run build`，並一併提交 `src/play-live-chat.js`
  和 `src/play-live-chat.js.map`，供 Go 編譯時嵌入

### 在其他 Go 專案使用

需要 Go 1.24 以上。以下範例使用 `src` 套件產生播放頁面。

```go
package main

import (
    "log"

    cplayer "github.com/ting1322/chat-player/src"
)

func main() {
    option := cplayer.NewOption()
    if err := cplayer.ProcessVideo(option, "XXX.mp4"); err != nil {
        log.Fatal(err)
    }
}
```

可設定的選項請參考 [commandline.go](src/commandline.go) 中的 `Option`，大部分都對應到前面的命令列選項。

如果要使用本機開發版本，可以在自己的 `go.mod` 加入以下設定，請依實際位置調整相對路徑。

```go.mod
replace github.com/ting1322/chat-player => ../chat-player
```

## 補充說明

1. 處理整個目錄時，程式只會尋找 `.mp4` 和 `.webm` 影片。程式不支援 `.mkv`。
2. 聊天室的貼圖會下載並存在 images 目錄，供離線使用。
   可以加參數 --no-download-pic 關閉這個下載功能，讓網頁使用線上的圖片。
   （不建議，考慮會員貼圖有刪除的可能）
3. 貼圖存檔的檔名，採用原始網址hash的值。相同貼圖、相同解析度只會下載一次。
   images 目錄可以供多個 htm 共用。
4. 可以提供時間軸 txt 檔，格式範例如下
   ```
   0:00:00 start
   0:01:30 chapter 1
   0:25:00 chapter 2
   ```
   例如影片是 `XXX.webm`，請把時間軸存成同一目錄下的 `XXX.txt`，程式就會自動讀取。
   目前單檔模式會忽略 `--set-list` 指定的檔名，目錄模式則不接受這個參數。
   時間軸會顯示在播放頁面下方，點選連結就能跳到指定時間。歌回的影片通常有好心人在留言區提供時間軸。
5. 一個比較無關的事情，直播中、預期直播結束會砍檔的影片想要備份聊天室，
   你需要同時開兩隻程式，可以選擇 yt-dlp + yt-dlp 開兩次，或是 yt-dlp + ytarchive。
   以前者來說，第一個 yt-dlp 需要下 `--write-subs --sub-langs live_chat --no-download`，
   專門下載聊天室，並開第二個 yt-dlp 加參數 `--no-write-subs` 不要聊天室只下載影片。
   第二個 yt-dlp 可以換成 ytarchive。
6. 測試過 久遠たま、伊冬ユナ、苺咲べりぃ的影片。如果其他人的影片有問題，給我 json 檔看看。

## 其他類似的專案

能讀取 yt-dlp 產生的 `.live_chat.json` 的軟體還蠻多的，大家想解決的問題也稍有不同。挑選時可以考慮以下幾點。

1. 想直接用瀏覽器開啟 HTML，還是也能接受在自己的電腦架設 HTTP Server？
2. 需要影片與聊天室雙向同步播放，還是只需要重播聊天室？
3. 想保留原始影片，還是能接受重新轉檔，把聊天室畫面嵌入影片？
4. 需要離線保存貼圖嗎？會員貼圖可能會被替換，也可能在會員功能關閉後消失。

| 專案                                                                                               | 影片同步   | 貼圖離線保存 | 直接開 HTML |
|----------------------------------------------------------------------------------------------------|------------|--------------|-------------|
| **chat-player**                                                                                    | 有         | 有           | 有          |
| [StreamVault](https://github.com/Rizmi/offline-stream-player)                                      | 有         | 有 (快取)    | 無          |
| [YT Live Chat Offline Player](https://github.com/salman-mohammad-khan/yt-live-chat-offline-player) | 有         | 無           | 有          |
| [Higgins Vision](https://higginsvision.francishigginsarchive.biz)                                  | 有         | 無           | —           |
| [YT Live Chat Replayer](https://github.com/AntonisTorb/YT-Live-Chat-Replayer)                      | 獨立播放   | 有           | 無          |
| [yt-chat-to-video](https://github.com/koshkokoshka/yt-chat-to-video)                               | 渲染成影片 | 有           | 無          |
| [chat-player-gui](https://github.com/kaminomono/chat-player-gui)                                   | 有         | 有           | 有          |
