import type { ChatMessage, MessageRun } from './chat_types';

function record(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown> : {};
}

function stringValue(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function simpleText(value: unknown): string {
    return stringValue(record(value).simpleText);
}

function thumbnail(image: unknown): string {
    const images = record(image).thumbnails;
    return Array.isArray(images) ? stringValue(record(images[images.length - 1]).url) : '';
}

function parseRuns(message: unknown): MessageRun[] {
    const runs = record(message).runs;
    const result: MessageRun[] = [];
    if (!Array.isArray(runs)) return result;
    for (const value of runs) {
        const run = record(value);
        if (typeof run.text === 'string') {
            result.push({ kind: 'text', text: run.text });
        } else {
            const url = thumbnail(record(run.emoji).image);
            if (url) result.push({ kind: 'emoji', url });
        }
    }
    return result;
}

export function parseChatLine(line: string): ChatMessage | null {
    let json: unknown;
    try {
        json = JSON.parse(line);
    } catch {
        return null;
    }
    const root = record(json);
    const replay = record(root.replayChatItemAction);
    const offset = replay.videoOffsetTimeMsec ?? root.videoOffsetTimeMsec;
    if (typeof offset !== 'number' && !stringValue(offset).trim()) return null;
    const timeInMs = Math.max(0, Number(offset));
    if (!Number.isFinite(timeInMs) || !Array.isArray(replay.actions)) return null;

    const action = record(replay.actions[0]);
    const item = record(record(action.addChatItemAction).item);
    if (item.liveChatTextMessageRenderer) {
        const data = record(item.liveChatTextMessageRenderer);
        const runs = parseRuns(data.message);
        if (!runs.length) return null;
        const badges: string[] = [];
        let moderator = false;
        const entries = Array.isArray(data.authorBadges) ? data.authorBadges : [];
        for (const entry of entries) {
            const badge = record(record(entry).liveChatAuthorBadgeRenderer);
            const url = thumbnail(badge.customThumbnail);
            if (url) badges.push(url);
            if (record(badge.icon).iconType === 'MODERATOR') moderator = true;
        }
        return {
            kind: 'text', timeInMs, author: simpleText(data.authorName), runs,
            member: entries.length > 0, moderator, badges,
        };
    }

    const paid = item.liveChatPaidMessageRenderer;
    if (paid || item.liveChatMembershipItemRenderer) {
        const data = record(paid ?? item.liveChatMembershipItemRenderer);
        return {
            kind: paid ? 'paid' : 'membership', timeInMs, author: simpleText(data.authorName),
            amount: simpleText(data.purchaseAmountText) || simpleText(data.headerSubtext),
            runs: parseRuns(data.message),
            colors: data.headerBackgroundColor == null ? undefined : {
                headerBackground: Number(data.headerBackgroundColor),
                headerText: Number(data.headerTextColor),
                bodyBackground: Number(data.bodyBackgroundColor),
                bodyText: Number(data.bodyTextColor),
            },
        };
    }

    if (item.liveChatPaidStickerRenderer) {
        const data = record(item.liveChatPaidStickerRenderer);
        return {
            kind: 'sticker', timeInMs, author: simpleText(data.authorName),
            amount: simpleText(data.purchaseAmountText), url: thumbnail(data.sticker),
            background: Number(data.moneyChipBackgroundColor),
            foreground: Number(data.moneyChipTextColor),
        };
    }

    const purchase = record(item.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer);
    const header = record(purchase.header).liveChatSponsorshipsHeaderRenderer;
    if (header) {
        const data = record(header);
        return { kind: 'purchase', timeInMs, author: simpleText(data.authorName), runs: parseRuns(data.primaryText) };
    }
    if (item.liveChatSponsorshipsGiftRedemptionAnnouncementRenderer) {
        const data = record(item.liveChatSponsorshipsGiftRedemptionAnnouncementRenderer);
        return { kind: 'redemption', timeInMs, author: simpleText(data.authorName), runs: parseRuns(data.message) };
    }
    if (item.giftMessageViewModel) {
        const data = record(item.giftMessageViewModel);
        return {
            kind: 'gift', timeInMs, author: stringValue(record(data.authorName).content),
            runs: [{ kind: 'text', text: stringValue(record(data.text).content) }],
        };
    }
    return null;
}
