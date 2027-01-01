package cplayer

import (
	"encoding/json"
	"log"
	"path/filepath"
	"strconv"
	"strings"
)

type jmap = map[string]any

func preprocessJson(option *Option, down ImgDownloader, jsonText, outDir string) (string, error) {
	if option.NoDownloadPic || len(jsonText) < 10 {
		return jsonText, nil
	}

	var jsonmap jmap
	json.Unmarshal([]byte(jsonText), &jsonmap)
	replayChat := jsonmap["replayChatItemAction"].(jmap)
	actions, exist := replayChat["actions"]
	if !exist {
		return jsonText, nil
	}
	for _, action := range actions.([]any) {
		_, exist = action.(jmap)["addChatItemAction"]
		if exist {
			var render jmap
			addChatItem := action.(jmap)["addChatItemAction"].(jmap)["item"].(jmap)
			if _, exist := addChatItem["liveChatTextMessageRenderer"]; exist {
				render = addChatItem["liveChatTextMessageRenderer"].(jmap)
			} else if _, exist := addChatItem["liveChatPaidMessageRenderer"]; exist {
				render = addChatItem["liveChatPaidMessageRenderer"].(jmap)
			} else if _, exist := addChatItem["liveChatViewerEngagementMessageRenderer"]; exist {
				// system message, don't care
			} else if _, exist := addChatItem["liveChatMembershipItemRenderer"]; exist {
				render = addChatItem["liveChatMembershipItemRenderer"].(jmap)
			} else if _, exist := addChatItem["liveChatPaidStickerRenderer"]; exist {
				// super stick
				render = addChatItem["liveChatPaidStickerRenderer"].(jmap)
			} else if _, exist := addChatItem["liveChatSponsorshipsGiftPurchaseAnnouncementRenderer"]; exist {
				// membership gift
			} else if _, exist := addChatItem["liveChatSponsorshipsGiftRedemptionAnnouncementRenderer"]; exist {
				// membership gift ??
				// unimplement
			} else if _, exist := addChatItem["giftMessageViewModel"]; exist {
				// XXX 送出 6 顆寶石的震驚
			} else if _, exist := addChatItem["liveChatPlaceholderItemRenderer"]; exist {
				// 不知道啥
			} else if _, exist := addChatItem["liveChatModeChangeMessageRenderer"]; exist {
				// 不知道啥，會有很長一大串
			} else {
				log.Printf("unknown addChatItemAction.item node: %v", jsonText)
				continue
			}

			if n, exist := render["authorBadges"]; exist {
				authorBadges := n.([]any)
				if len(authorBadges) > 0 {
					liveChatAuthorBadgeRenderer := authorBadges[0].(jmap)["liveChatAuthorBadgeRenderer"].(jmap)
					if n, exist := liveChatAuthorBadgeRenderer["customThumbnail"]; exist {
						customThumbnail := n.(jmap)
						if n, exist := customThumbnail["thumbnails"]; exist {
							thumbnails := n.([]any)
							for _, thumbnail := range thumbnails {
								image_url := thumbnail.(jmap)["url"].(string)
								thumbnail.(jmap)["url"] = downloadImageURL(down, outDir, image_url)
							}
						}

					}
				}
			}

			if _, exist := render["message"]; exist {
				runs := render["message"].(jmap)["runs"].([]any)

				for _, run := range runs {
					if _, exist := run.(jmap)["emoji"]; exist {
						emoji := run.(jmap)["emoji"].(jmap)
						thumbnails := emoji["image"].(jmap)["thumbnails"].([]any)
						for _, thumbnail := range thumbnails {
							image_url := thumbnail.(jmap)["url"].(string)
							thumbnail.(jmap)["url"] = downloadImageURL(down, outDir, image_url)
						}
					}
				}
			} else if _, exist := render["sticker"]; exist {
				thumbnails := render["sticker"].(jmap)["thumbnails"].([]any)
				for _, thumbnail := range thumbnails {
					image_url := thumbnail.(jmap)["url"].(string)
					thumbnail.(jmap)["url"] = downloadImageURL(down, outDir, image_url)
				}
			}
		}
	}
	if _, exist := replayChat["videoOffsetTimeMsec"]; exist && option.TimeOffsetInSec != 0 {
		timeInMs, err := strconv.Atoi(replayChat["videoOffsetTimeMsec"].(string))
		if err == nil {
			timeInMs += option.TimeOffsetInSec * 1000
			if timeInMs < 0 {
				timeInMs = 0
			}
			replayChat["videoOffsetTimeMsec"] = strconv.Itoa(timeInMs)
		}
	} else if _, exist := jsonmap["videoOffsetTimeMsec"]; exist && option.TimeOffsetInSec != 0 {
		timeInMs, err := strconv.Atoi(jsonmap["videoOffsetTimeMsec"].(string))
		if err == nil {
			timeInMs += option.TimeOffsetInSec * 1000
			if timeInMs < 0 {
				timeInMs = 0
			}
			jsonmap["videoOffsetTimeMsec"] = strconv.Itoa(timeInMs)
		}
	}

	jsondata, err := json.Marshal(jsonmap)
	if err != nil {
		return jsonText, nil
	}
	text := string(jsondata)
	text = strings.ReplaceAll(text, "</", "\\u003C/")
	return text, nil
}

// A failed download returns the original URL, not a local filename.
func downloadImageURL(down ImgDownloader, outDir, imageURL string) string {
	filename := down.Download(filepath.Join(outDir, hashUrlFilename(imageURL)), imageURL)
	if filename == imageURL || strings.HasPrefix(filename, "https://") || strings.HasPrefix(filename, "http://") || strings.HasPrefix(filename, "//") {
		return filename
	}
	localPath, err := filepath.Rel(outDir, filename)
	if err != nil {
		return imageURL
	}
	return filepath.ToSlash(localPath)
}
