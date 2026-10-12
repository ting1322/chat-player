const video1 = <HTMLVideoElement>document.getElementById('video1');
const chat_div = <HTMLDivElement>document.getElementById('live-chat');
const timestamp_div = <HTMLDivElement>document.getElementById('timestamp');
const timestamp_templ = <HTMLDivElement>document.getElementById('timestamp-template');
const option_sync = <HTMLInputElement>document.getElementById('option-sync');
const chat_array: number[] = [];

import { LiveChatItem, LiveChatSC } from './html_template'
import { prettyFormatTime } from './strfmt'
import { attachToggleThemeButton } from './theme_btn'

function resizeChatDiv() {
    const height = video1.getClientRects()[0].height
    chat_div.style.height = (height - 5) + "px";
}

// 針對直立影片（寬度比高度還要小），預設的 css width:70% 不管用
// 很直覺得設定 max-height 或是 height 也是不管用
// 所以我們需要根據影片以及視窗的長寬比例來計算一個 % 數。
function resizeShortVideo() {
    const v_height = video1.getClientRects()[0].height;
    const v_width = video1.getClientRects()[0].width;
    if (v_height > v_width) {
        const w_height = window.innerHeight;
        const w_width = window.innerWidth;
        const target_height = w_height * 0.8;
        const target_width = (v_width / v_height) * target_height;
        const target_percent = Math.floor((target_width * 100) / w_width);
        video1.style.width = target_percent + "%";
        video1.style.paddingLeft = "5em";
        video1.style.paddingRight = "5em";
        //video1.style.width = "22%";
    }
}

window.addEventListener("resize", resizeChatDiv);
video1.addEventListener("resize", resizeChatDiv);

async function wait(timeInMs: number) {
    await new Promise(resolve => setTimeout(resolve, timeInMs));
}

async function create_chat_item(json_text: string) {
    if (json_text.length < 10)
        return;
    var json;
    try {
        json = JSON.parse(json_text);
    } catch (e) {
        console.log('parse json error: ' + json_text);
        return;
    }
    if (!('replayChatItemAction' in json))
        return;
    var timeInMs = -1;
    if ('videoOffsetTimeMsec' in json.replayChatItemAction)
        timeInMs = json.replayChatItemAction.videoOffsetTimeMsec;
    else if ('videoOffsetTimeMsec' in json)
        timeInMs = json.videoOffsetTimeMsec;
    else {
        console.log('error: not found videoOffsetTimeMsec');
        return;
    }
    timeInMs = Math.max(timeInMs, 0)

    var o;
    if (json.replayChatItemAction.actions.length > 0) {
        const action = json.replayChatItemAction.actions[0];
        if ('addChatItemAction' in action &&
            'item' in action.addChatItemAction) {

            const actionItem = action.addChatItemAction.item;
            if ('liveChatTextMessageRenderer' in actionItem) {
                o = render_liveChatTextMessage(actionItem.liveChatTextMessageRenderer, timeInMs);
            } else if ('liveChatPaidMessageRenderer' in actionItem) {
                o = render_liveChatPaidMessage(actionItem.liveChatPaidMessageRenderer, timeInMs);
            } else if ('liveChatMembershipItemRenderer' in actionItem) {
                o = render_liveChatPaidMessage(actionItem.liveChatMembershipItemRenderer, timeInMs);
            } else if ('liveChatPaidStickerRenderer' in actionItem) {
                o = render_liveChatSticker(actionItem.liveChatPaidStickerRenderer, timeInMs);
            } else if ('liveChatSponsorshipsGiftPurchaseAnnouncementRenderer' in actionItem) {
                o = render_liveChatGift(actionItem.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer, timeInMs);
            } else if ('liveChatSponsorshipsGiftRedemptionAnnouncementRenderer' in actionItem) {
                // 收到會員禮物
                o = render_liveChatGiftRedemption(actionItem.liveChatSponsorshipsGiftRedemptionAnnouncementRenderer, timeInMs);
            } else if ('giftMessageViewModel' in actionItem) {
                // XXX 送出 6 顆寶石的震驚
                o = render_giftMessageViewModel(actionItem.giftMessageViewModel, timeInMs);
            } else if ('liveChatTickerSponsorItemRenderer' in actionItem) {
            }
        }
    }

    if (o != null) {
        chat_array.push(timeInMs);
        chat_div.appendChild(o.node);
    }
}

function render_liveChatTextMessage(liveChatTextMessageRenderer: any, timeInMs: number) {
    var hasText = false;
    var o = new LiveChatItem(timeInMs, comment_time_click);

    if (!('message' in liveChatTextMessageRenderer)) {
        return;
    }
    if (!('runs' in liveChatTextMessageRenderer.message)) {
        return;
    }

    var hasText = false;
    const runs = liveChatTextMessageRenderer.message.runs;
    o.c_content.innerHTML = "";
    for (const run of runs) {
        if ('text' in run) {
            let span = document.createElement('span');
            span.innerHTML = run.text;
            o.c_content.appendChild(span);
            hasText = true;
        }
        else if ('emoji' in run) {
            const emoji = run.emoji;
            if ('image' in emoji && 'thumbnails' in emoji.image) {
                let thumbnails = emoji.image.thumbnails;
                let image_url = thumbnails[thumbnails.length - 1].url;
                let img = document.createElement('img');
                img.setAttribute('src', image_url);
                img.setAttribute('class', 'emoji');
                //img.setAttribute('width', '1em');
                o.c_content.appendChild(img);
                hasText = true;
            }
        } else {
            console.log('unknown message');
        }
    }
    if ('authorName' in liveChatTextMessageRenderer) {
        const authorName = liveChatTextMessageRenderer.authorName;
        if ('simpleText' in authorName) {
            o.c_name.innerHTML = authorName.simpleText;
        } else {
            console.log('unknown authorName');
        }
    }
    if ('authorBadges' in liveChatTextMessageRenderer) {
        for (const authorBadge of liveChatTextMessageRenderer.authorBadges) {
            o.c_name.classList.add("member");
            let liveChatAuthorBadgeRenderer = authorBadge.liveChatAuthorBadgeRenderer;
            if ('customThumbnail' in liveChatAuthorBadgeRenderer &&
                'thumbnails' in liveChatAuthorBadgeRenderer.customThumbnail) {
                let thumbnails = liveChatAuthorBadgeRenderer.customThumbnail.thumbnails;
                let image_url = thumbnails[thumbnails.length - 1].url;
                let img = document.createElement('img');
                img.setAttribute('src', image_url);
                o.c_badges.appendChild(img);
            }
            if ('icon' in liveChatAuthorBadgeRenderer && 'iconType' in liveChatAuthorBadgeRenderer.icon) {
                const iconType = liveChatAuthorBadgeRenderer.icon.iconType;
                if (iconType == 'MODERATOR') {
                    o.c_name.classList.add("moderator");
                }
            }
        }
    }
    if (hasText) {
        return o;
    }
    return null;
}

function render_liveChatPaidMessage(liveChatPaidMessageRenderer: any, timeInMs: number) {
    var o = new LiveChatSC(timeInMs, comment_time_click)

    if ('headerBackgroundColor' in liveChatPaidMessageRenderer) {
        o.c_header.style.backgroundColor = toColor(liveChatPaidMessageRenderer.headerBackgroundColor);
        o.c_header.style.color = toColor(liveChatPaidMessageRenderer.headerTextColor);
        o.c_text.style.backgroundColor = toColor(liveChatPaidMessageRenderer.bodyBackgroundColor);
        o.c_text.style.color = toColor(liveChatPaidMessageRenderer.bodyTextColor);
    } else {
        o.c_header.style.backgroundColor = "rgb(10, 128, 67)";
        o.c_header.style.color = "rgb(0,0,0)";
        o.c_text.style.backgroundColor = "rgb(15, 157, 88)";
        o.c_text.style.color = "rgb(0,0,0)"
    }

    if ('purchaseAmountText' in liveChatPaidMessageRenderer &&
        'simpleText' in liveChatPaidMessageRenderer.purchaseAmountText) {
        o.c_paid.innerHTML = liveChatPaidMessageRenderer.purchaseAmountText.simpleText;
    } else if ('headerSubtext' in liveChatPaidMessageRenderer &&
        'simpleText' in liveChatPaidMessageRenderer.headerSubtext) {
        o.c_paid.innerHTML = liveChatPaidMessageRenderer.headerSubtext.simpleText;
    }

    if ('message' in liveChatPaidMessageRenderer &&
        'runs' in liveChatPaidMessageRenderer.message) {
        const runs = liveChatPaidMessageRenderer.message.runs;
        o.c_text.innerHTML = "";
        for (const run of runs) {
            if ('text' in run) {
                let span = document.createElement('span');
                span.innerHTML = run.text;
                o.c_text.appendChild(span);
            }
            else if ('emoji' in run) {
                const emoji = run.emoji;
                var image_url = "";
                if ('image' in emoji && 'thumbnails' in emoji.image) {
                    let thumbnails = emoji.image.thumbnails;
                    image_url = thumbnails[thumbnails.length - 1].url;
                    let img = document.createElement('img');
                    img.setAttribute('src', image_url);
                    img.setAttribute('class', 'emoji');
                    //img.setAttribute('width', '1em');
                    o.c_text.appendChild(img);
                }
            } else {
                console.log('unknown message');
            }
        }
    }
    if ('authorName' in liveChatPaidMessageRenderer) {
        const authorName = liveChatPaidMessageRenderer.authorName;
        if ('simpleText' in authorName) {
            o.c_name.innerHTML = authorName.simpleText;
        } else {
            console.log('unknown authorName');
        }
    }
    return o;
}

function render_liveChatSticker(liveChatPaidStickerRenderer: any, timeInMs: number) {
    var o = new LiveChatSC(timeInMs, comment_time_click);
    o.c_header.style.backgroundColor = toColor(liveChatPaidStickerRenderer.moneyChipBackgroundColor);
    o.c_header.style.color = toColor(liveChatPaidStickerRenderer.moneyChipTextColor);
    o.c_text.style.backgroundColor = toColor(liveChatPaidStickerRenderer.moneyChipBackgroundColor);
    o.c_text.style.color = toColor(liveChatPaidStickerRenderer.moneyChipTextColor);
    o.setStickerMode();

    if ('purchaseAmountText' in liveChatPaidStickerRenderer &&
        'simpleText' in liveChatPaidStickerRenderer.purchaseAmountText) {
        o.c_paid.innerHTML = liveChatPaidStickerRenderer.purchaseAmountText.simpleText;
    }

    if ('sticker' in liveChatPaidStickerRenderer &&
        'thumbnails' in liveChatPaidStickerRenderer.sticker) {
        const thumbnails = liveChatPaidStickerRenderer.sticker.thumbnails;
        let image_url = thumbnails[thumbnails.length - 1].url;
        let img = document.createElement('img');
        img.setAttribute('src', image_url);
        img.setAttribute('class', 'sticker');
        //img.setAttribute('width', '1em');
        o.c_text.appendChild(img);
    }
    if ('authorName' in liveChatPaidStickerRenderer) {
        const authorName = liveChatPaidStickerRenderer.authorName;
        if ('simpleText' in authorName) {
            o.c_name.innerHTML = authorName.simpleText;
        } else {
            console.log('unknown authorName');
        }
    }
    return o;
}

function render_liveChatGift(liveChatSponsorshipsGiftPurchaseAnnouncementRenderer: any, timeInMs: number) {
    if (!('header' in liveChatSponsorshipsGiftPurchaseAnnouncementRenderer))
        return;
    const header = liveChatSponsorshipsGiftPurchaseAnnouncementRenderer.header;
    if (!('liveChatSponsorshipsHeaderRenderer' in header))
        return;
    const renderer = header.liveChatSponsorshipsHeaderRenderer;

    var o = new LiveChatSC(timeInMs, comment_time_click);
    o.c_header.style.backgroundColor = "rgb(10, 128, 67)";
    o.c_header.style.color = "rgb(0,0,0)";
    o.c_text.innerHTML = "";

    if ('authorName' in renderer) {
        const authorName = renderer.authorName;
        if ('simpleText' in authorName) {
            o.c_name.innerHTML = authorName.simpleText;
        } else {
            console.log('unknown authorName');
        }
    }

    if ('primaryText' in renderer) {
        const runs = renderer.primaryText.runs;
        o.c_paid.innerHTML = "";
        for (const run of runs) {
            if ('text' in run) {
                let span = document.createElement('span');
                span.innerHTML = run.text;
                o.c_paid.appendChild(span);
            } else {
                console.log('unknown message');
            }
        }
    }
    return o
}

function render_liveChatGiftRedemption(redempt: any, timeInMs: number) {
    var o = new LiveChatItem(timeInMs, comment_time_click);
    o.c_content.innerHTML = "";
    o.c_content.classList.add("gray");

    if ('authorName' in redempt) {
        const authorName = redempt.authorName;
        if ('simpleText' in authorName) {
            o.c_name.innerHTML = authorName.simpleText;
        } else {
            console.log('unknown authorName');
        }
    }

    if ('message' in redempt) {
        const runs = redempt.message.runs;
        for (const run of runs) {
            if ('text' in run) {
                let span = document.createElement('span');
                span.innerHTML = run.text;
                o.c_content.appendChild(span);
            } else {
                console.log('unknown message');
            }
        }
    }
    return o
}

function render_giftMessageViewModel(gift: any, timeInMs: number) {
    let o = new LiveChatSC(timeInMs, comment_time_click);
    o.setGiftMode();
    o.c_text.innerHTML = "";

    if ('authorName' in gift) {
        o.c_name.innerHTML = gift.authorName.content;
    }

    if ('text' in gift) {
        let span = document.createElement('span');
        span.innerHTML = gift.text.content;
        o.c_paid.innerHTML = "";
        o.c_text.innerHTML = "";
        o.c_text.appendChild(span);
    }
    return o
}

function toColor(num: number) {
    num >>>= 0;
    var b = num & 0xFF,
        g = (num & 0xFF00) >>> 8,
        r = (num & 0xFF0000) >>> 16,
        a = ((num & 0xFF000000) >>> 24) / 255;
    return "rgba(" + [r, g, b, a].join(",") + ")";
}

async function init_js_from_embedded() {
    let pre = <HTMLPreElement>document.getElementById('live-chat-json-text');
    const text = pre.innerHTML;
    var json_lines = text.split(/\r?\n/);

    var idx = 0;
    for (const json_line of json_lines) {
        create_chat_item(json_line);
        idx += 1;
        // 由於 JSON.parse 需要時間，每 256 次就放開 thread 50ms
        // 讓其他UI能夠更新
        if ((idx & 0xFF) == 0) {
            await wait(50);
        }
    }
}

function init_setlist_from_embedded() {
    let pre = <HTMLPreElement>document.getElementById('setlist-json-text');
    let json_text = pre.innerHTML;
    if (json_text.length == 0)
        return;
    var json;
    try {
        json = JSON.parse(json_text);
    } catch (e) {
        console.log('parse json error: ' + json_text);
        return;
    }
    for (const chapter of json) {
        const node = <HTMLDivElement>timestamp_templ.cloneNode(true);
        node.removeAttribute('id');
        let t_time = <HTMLSpanElement>node.getElementsByClassName('t_time')[0];
        let t_title = <HTMLSpanElement>node.getElementsByClassName('t_title')[0];
        t_time.innerHTML = prettyFormatTime(chapter.time_in_ms);
        t_title.innerHTML = chapter.title;
        t_time.setAttribute('time_in_ms', chapter.time_in_ms);
        timestamp_div.appendChild(node)
        t_time.onclick = timestamp_click;
    }
}

function comment_time_click(eventArg: PointerEvent) {
    const element = <HTMLSpanElement>eventArg.currentTarget;
    let timeMsStr = element.getAttribute('time_in_ms');
    if (timeMsStr == null)
        return;
    const timeInMs = parseInt(timeMsStr);
    video1.currentTime = timeInMs / 1000;
}

function timestamp_click(eventArg: PointerEvent) {
    const element = <HTMLSpanElement>eventArg.currentTarget;
    let timeMsStr = element.getAttribute('time_in_ms');
    if (timeMsStr == null)
        return;
    const timeInMs = parseInt(timeMsStr);
    video1.currentTime = timeInMs / 1000;
}

function sync_live_chat() {
    const current_time_in_ms = video1.currentTime * 1000;
    var i = 0;
    for (i = 0; i < chat_array.length; i++) {
        if (chat_array[i] >= current_time_in_ms) {
            break;
        }
    }

    if (i == chat_array.length) {
        i = chat_array.length - 1;
    }

    const div_y = chat_div.getBoundingClientRect().bottom - 100;
    const child_y = chat_div.children[i].getBoundingClientRect().y;
    const scrollTop = chat_div.scrollTop;

    const scroll_target = child_y - div_y + scrollTop;
    chat_div.scrollTo({
        top: scroll_target,
        behavior: "smooth"
    });
}

function sync_live_chat_work() {
    if (!video1.paused && option_sync.checked) {
        sync_live_chat();
    }
    setTimeout(sync_live_chat_work, 500);
}

video1.onseeked = function() {
    if (video1.paused && option_sync.checked) {
        sync_live_chat();
    }
}

attachToggleThemeButton();

init_js_from_embedded();
init_setlist_from_embedded();

setTimeout(sync_live_chat_work, 700);
setTimeout(resizeChatDiv, 700); // for the mp4 without video (m4a?), the resize event will never trigger.
setTimeout(resizeShortVideo, 500);
