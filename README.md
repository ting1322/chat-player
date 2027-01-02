English | [繁體中文](README.zh-TW.md) | [Changelog](CHANGELOG.md)

# Chat Player

Replay a YouTube live stream offline with its chat in sync. Chat Player pairs a local video with the `.live_chat.json` file saved by [yt-dlp](https://github.com/yt-dlp/yt-dlp).

[Download for Windows x86-64](https://github.com/ting1322/chat-player/releases/latest/download/chatplayer-windows-x86-64.zip) · [All downloads](https://github.com/ting1322/chat-player/releases/latest)

Prefer a graphical interface? Check out [神ノもの’s chat-player-gui](https://github.com/kaminomono/chat-player-gui).

## Features

- Open the generated `.htm` file directly in your browser. No web server is required.
  - Supply your own MP4 or WebM video.
  - Chat Player embeds the chat in the page and downloads emoji to `images/` by default.
  - If you move the page, keep the video and `images/` in the same relative locations.
- Seek through the video and the chat scrolls to match.
- Click a chat timestamp to jump to that moment in the video.
- Add clickable chapters from a text file.

## Getting started

1. Include these options when downloading the video with yt-dlp to save the chat alongside it.

   ```text
   --write-subs --sub-langs live_chat
   ```

2. Extract `chatplayer.exe` into the folder containing both files and run it there. For example, your folder might contain these files.

   ```text
   2022-04-07.mp4
   2022-04-07.live_chat.json
   chatplayer.exe
   ```

3. Open `2022-04-07.mp4.htm` in Firefox. The page includes JavaScript and CSS unless you specify `-split-res`.

### Command-line options

```text
chatplayer [options] [file or directory]

  -chat-json string
        Path to the live chat JSON file downloaded by yt-dlp.
  -force-dark
        Use a dark background regardless of the browser's color scheme.
  -no-download-pic
        Load emoji from YouTube each time the page opens.
  -offset int
        Chat time offset in seconds.
  -out-dir string
        Override the output directory for the generated files.
  -output string
        Output path. Defaults to the video path with .htm appended.
  -set-list string
        Currently ignored in single-file mode. Use a matching .txt file.
  -split-res
        Write JavaScript and CSS to separate files.
  -version
        Print the version and exit.
```

For `XXX.mp4`, Chat Player looks for `XXX.live_chat.json` beside the video and writes `XXX.mp4.htm` to the same directory by default.

## Build from source

Most users can download a Windows or Linux x86-64 binary from [Releases](https://github.com/ting1322/chat-player/releases/latest).
On macOS or ARM devices, you may need to build from source.

For a Linux x86-64 build, install Go 1.24, Node.js v24.13.1, npm, Git, and zip, then run the following commands.

```sh
git clone https://github.com/ting1322/chat-player.git
cd chat-player
bash build.sh
```

The build script produces `chatplayer` for Linux and `chatplayer.exe` for Windows in the project root.

### Editing the player JavaScript

The TypeScript source lives in `ts/`. Run `npm install` in the project root before your first build.
After editing the source, run `npm run build` and commit both `src/play-live-chat.js` and `src/play-live-chat.js.map`. Go embeds these files at compile time.

### Using Chat Player in another Go project

With Go 1.24 or later, you can generate a playback page using the `src` package.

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

See `Option` in [commandline.go](src/commandline.go) for the available settings. Most correspond to the command-line options above.

To use a local checkout during development, add the following line to your project's `go.mod` and adjust the relative path as needed.

```go.mod
replace github.com/ting1322/chat-player => ../chat-player
```

## Playback and archiving tips

1. Directory mode looks for `.mp4` and `.webm` files. Chat Player does not support `.mkv`.
2. Keep the default emoji downloads enabled if you want to preserve members-only emoji. With `--no-download-pic`, the page relies on the original images remaining available online.
3. Chat Player hashes each image URL to generate a filename. Multiple pages can share one `images/` directory and reuse images from the same URL.
4. To add chapters to `XXX.webm`, save a file named `XXX.txt` beside it. For singing streams, you can often find song timestamps in the comments.

   ```text
   0:00:00 start
   0:01:30 chapter 1
   0:25:00 chapter 2
   ```

   Click a chapter below the player to jump to that time. Single-file mode currently ignores the filename passed to `--set-list`, and directory mode rejects the option.

5. If a stream might disappear as soon as it ends, capture the chat and video in parallel while it’s live. Run yt-dlp with `--write-subs --sub-langs live_chat --no-download` for chat. For video, run a second instance with `--no-write-subs` or use ytarchive.
6. Chat Player has been tested with streams by 久遠たま, 伊冬ユナ, and 苺咲べりぃ. If another stream gives you trouble, please share a sample of the chat JSON to help reproduce the issue.

## Related projects

Several tools can read yt-dlp’s `.live_chat.json` files. Here are a few questions to help you choose.

1. Do you want to open an HTML file directly, or are you comfortable running a local web server?
2. Do you need to seek from both the video and the chat, or is chat replay alone enough?
3. Do you want to keep the original video, or would you prefer to render chat into the video?
4. Do you want to keep a local copy of emoji in case the channel changes them or ends its membership program?

| Project | Video sync | Offline emoji | Open HTML directly |
|----------------------------------------------------------------------------------------------------|------------|--------------|-------------|
| **chat-player** | Yes | Yes | Yes |
| [StreamVault](https://github.com/Rizmi/offline-stream-player) | Yes | Yes (cache) | No |
| [YT Live Chat Offline Player](https://github.com/salman-mohammad-khan/yt-live-chat-offline-player) | Yes | No | Yes |
| [Higgins Vision](https://higginsvision.francishigginsarchive.biz) | Yes | No | — |
| [YT Live Chat Replayer](https://github.com/AntonisTorb/YT-Live-Chat-Replayer) | Chat only | Yes | No |
| [yt-chat-to-video](https://github.com/koshkokoshka/yt-chat-to-video) | Rendered video | Yes | No |
| [chat-player-gui](https://github.com/kaminomono/chat-player-gui) | Yes | Yes | Yes |
