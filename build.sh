#!/bin/bash

set -e -x

ver=`cat version.txt`-`git rev-parse --short HEAD`

rm -f chatplayer \
   chatplayer.exe \
   chatplayer-linux-x86-64.zip \
   chatplayer-windows-x86-64.zip

npm install

npm run build

go test ./...

go build -o chatplayer -ldflags "-X main.programVersion=$ver" ./src/tool

zip chatplayer-linux-x86-64.zip chatplayer

GOOS=windows go build -o chatplayer.exe -ldflags "-X main.programVersion=$ver" ./src/tool

zip chatplayer-windows-x86-64.zip chatplayer.exe
