# [下載點](https://github.com/ting1322/chat-player/releases/latest/download/chatplayer-windows-x86-64.zip)

yt-dlp 下載的 XXX.live-chat.json 聊天室紀錄檔，可以用這個專案播放。

另外有好心人做了GUI以及其他改善 [神ノもの的repo](https://github.com/kaminomono/chat-player-gui)

# 功能

- 下載聊天室的貼圖，供離線使用。
- 滑鼠拉動影片時間軸時，同步捲動聊天室。
- 點聊天室的紀錄的時間，把影片跳到指定時間。
- 時間軸 (特定格式.txt)

# 使用方式

1. 你要先學會用 [yt-dlp](https://github.com/yt-dlp/yt-dlp) ，抓影片加上參數抓聊天室 json 檔案
   ```
   --write-subs --sub-langs live_chat
   ```
2. 安裝 python 3 (如果是使用.exe版本的話就不用)
3. 把程式放在影片的旁邊，然後執行他。
   如果有檔案
   ```
   D:\vtuber\maisaki-berry\2022-04-07-メン限\2022-04-07.mp4
   D:\vtuber\maisaki-berry\2022-04-07-メン限\2022-04-07.live_chat.json
   ```
   那就把程式放在 D:\vtuber\maisaki-berry\2022-04-07-メン限\chatplayer.exe，然後執行他。
   **注意** 只能使用 mp4 與 webm。mkv 沒辦法播放。
4. 會看到產生htm檔案，還有.js檔案與 image 目錄，用 firefox 開 htm 檔。

## 完整 command line

```
chatplay [option] [file or directory]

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
        輸出目錄，預設是目前工作目錄
  -output string
        output html file, 不指定就是目前工作目錄跟影片同檔名的htm
  -set-list string
        時間軸 txt 檔
  -split-res
        分離 javascript, css 檔案，預設是嵌在html裡面
 ```

輸出檔案預設在影片檔旁邊，檔名為影片檔 + .htm。
json 檔案預設是影片檔名 + live_chat.json，這也是 yt-dlp 下載下來預設的檔名。

# Build from source

正常人不需要編譯，直接下載最新的 exe 即可。
下載區有提供 windows-x86-64 與 linux-x86-64 執行檔。
如果你是蘋果電腦，或是更奇怪的 arm 之類，可能需要編譯。

1. 需要 golang 1.24, node.js v24.13.1
2. git clone https://github.com/ting1322/chat-player.git
3. 執行 build.sh
4. 得到 chatplayer.exe

## 在其他 Go 專案使用

需要 Go 1.24 以上。請選用包含此目錄結構的版本，並將 import 改為

```go
import cplayer "github.com/ting1322/chat-player/src"
```

原有的 `cplayer.NewOption()` 等呼叫可以保留。本機開發時，請將其他專案的
`go.mod` 中舊的子模組依賴移除，改用以下設定，再執行 `go mod tidy`。
請依實際位置調整相對路徑。

```go
replace github.com/ting1322/chat-player => ../chat-player
```

命令列工具可在本專案根目錄執行 `go run ./src/tool`。
修改 `ts/` 後請執行 `npm run build`，並一併提交 `src/play-live-chat.js`
和 `src/play-live-chat.js.map`，供 Go 編譯時嵌入。

# 補充說明

1. 影片必須是 mp4 或 webm，瀏覽器只能播放這兩種。千萬別用 mkv。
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
   文字檔如果放在 XXX.webm 旁邊，命名為 set-list.txt，會自動讀入。
   其他檔案名稱可以用 --set-list FILENAME.txt 輸入。
5. 一個比較無關的事情，直播中、預期直播結束會砍檔的影片想要備份聊天室，
   你需要同時開兩隻程式，可以選擇 yt-dlp + yt-dlp 開兩次，或是 yt-dlp + ytarchive。
   以前者來說，第一個 yt-dlp 需要下 `--write-subs --sub-langs live_chat --no-download`，
   專門下載聊天室，並開第二個 yt-dlp 加參數 `--no-write-subs` 不要聊天室只下載影片。
   第二個 yt-dlp 可以換成 ytarchive。
6. 測試過 久遠たま、伊冬ユナ、苺咲べりぃ的影片。如果其他人的影片有問題，給我 json 檔看看。
   有貓耳的話，處理速度會比較快。
   
# change log

從新到舊

## 2026-12-26 v1.2.1

1. 瀏覽器端js改善效能，聊天室很多的時候。 （由codex GPT-6.3 Astra修改）
2. github 發布版本的機制改用 gh cli （由codex GPT-6.3 Astra修改）

## 2026-11-28 v1.2.0

1. 改善網頁界面顯示，感謝 神ノもの
  * 修正不正確的影片大小，特別是直式影片
  * 會員徽章的大小設定沒有作用
  * 影片與聊天室置中顯示
  * 增加滿版顯示模式

## 2026-10-12 v1.1.1

1. .js 改為 .ts (typescript) 並修正一些compile warning
2. 聊天室板手 (moderator) 改為藍色

## 2026-07-11 v1.1.0

1. 增加顯示收到會員禮物以及送出xx寶石兩種新東西
2. 增加一個按鈕以便切換黑白配色

## 2026-05-10 v1.0.5

1. 修正負數的 `-offset -15959` 沒有把時間軸往前拉。
   使用的場景是：太早抓 live_chat.json，在直播還沒開始前。
2. 增加 `-force-dark` 參數，強制使用黑底配色

## 2025-09-30 v1.0.3

1. 修正直式影片（高度比寬度大）顯示超出螢幕範圍，改為限制高度在大概
   80% 左右。css 的 `max-height` 不知道為什麼不起作用，所以是依據比例
   算出 `width` 寬度的 `%` 數。
2. 即使取消勾選「聊天室自動捲動」，暫停狀態做影片 seek 仍然會連動聊天
   室。改為不連動。

1.0.0 到 1.0.3 中間的版本不重要，有些改過去討論完又改回來的東西。

## 2024-02-10 v1.0.0

1. 加入 checkbox 可以隨時關閉聊天室自動捲動。
   有時候會想要一邊撥影片，一邊用滑鼠捲動聊天室。
2. 很久沒動這份程式，版號就從 1.0.0 開始吧。

## 2022-11-06 v0.5.2

1. 支援顯示 super sticker、member free message、membership gift。
2. play-live-chat.js 預設嵌入 htm 之中，這個 js 檔案可以刪掉了。
   (新增參數 -split-res 模仿舊版行為，分離的 js 唯一的好處是 debug)
3. 預設的 .htm 輸出目錄改為影片的旁邊。
   (可以用 -out-dir 指定輸出目錄，可以模仿舊版行為)
4. 改善畫面顯示編排，尤其是當視窗改變大小時。
5. 轉檔程式改用 golang 取代 python。
   指令參數格式有點不一樣，帶減號的 option 放在前面，而檔名或目錄必須在最後面。

## 2022-05-22 v0.3.3

1. 支援目錄作為參數，抓目錄下所有 webm 與 mp4
2. 修正 windows 10 的 edge 瀏覽器按時間沒辦法跳到影片時間

## 2022-05-03 v0.3.1

第一個能在 windows 跑的版本 (先前都有問題，而我沒試過)
