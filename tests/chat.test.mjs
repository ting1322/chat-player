import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseChatLine } from '../ts/chat_parser.ts';
import { ChatTimeline } from '../ts/chat_sync.ts';
import { prettyFormatTime } from '../ts/strfmt.ts';

function parse(item, offset = '123') {
    return parseChatLine(JSON.stringify({
        videoOffsetTimeMsec: offset,
        replayChatItemAction: { actions: [{ addChatItemAction: { item } }] },
    }));
}

test('existing YouTube replay fixture includes emoji', () => {
    const chat = parseChatLine(readFileSync('pkg/cplayer/testdata/chat-message.json', 'utf8'));
    assert.equal(chat.kind, 'text');
    assert.equal(chat.timeInMs, 0);
    assert.ok(chat.runs.some(run => run.kind === 'emoji' && run.url.endsWith('emoji_u1f31a.svg')));
});

test('ignore malformed lines, empty thumbnails and invalid offsets', () => {
    for (const line of ['', '{', 'null', '{}', '{"replayChatItemAction":{"actions":[]}}']) {
        assert.equal(parseChatLine(line), null);
    }
    assert.equal(parse({ giftMessageViewModel: {} }, 'invalid'), null);
    const message = { runs: [{ emoji: { image: { thumbnails: [] } } }] };
    assert.equal(parse({ liveChatTextMessageRenderer: { message } }), null);
});

test('preserve literal text, badges and moderator status', () => {
    const text = '<b>&amp;</b>';
    const message = { runs: [{ text }] };
    const authorBadges = [{ liveChatAuthorBadgeRenderer: {
        customThumbnail: { thumbnails: [{ url: 'small' }, { url: 'large' }] },
        icon: { iconType: 'MODERATOR' },
    } }];
    const chat = parse({ liveChatTextMessageRenderer: { message, authorBadges } }, '-1');
    assert.equal(chat.timeInMs, 0);
    assert.deepEqual(chat.runs, [{ kind: 'text', text }]);
    assert.deepEqual(chat.badges, ['large']);
    assert.ok(chat.member && chat.moderator);
});

test('paid, membership, sticker and gift variants', () => {
    const simpleText = 'NT$100';
    const runs = [{ text: 'hello' }];
    const paid = parse({ liveChatPaidMessageRenderer: { purchaseAmountText: { simpleText } } });
    assert.equal(paid.amount, simpleText);
    assert.equal(paid.kind, 'paid');
    assert.equal(paid.timeInMs, 123);
    const member = parse({ liveChatMembershipItemRenderer: { headerSubtext: { simpleText: 'joined' } } });
    assert.equal(member.kind, 'membership');
    assert.equal(member.amount, 'joined');
    const sticker = parse({ liveChatPaidStickerRenderer: { sticker: { thumbnails: [{ url: 'pic' }] } } });
    assert.equal(sticker.kind, 'sticker');
    assert.equal(sticker.url, 'pic');
    const header = { liveChatSponsorshipsHeaderRenderer: { primaryText: { runs } } };
    for (const [kind, item] of [
        ['purchase', { liveChatSponsorshipsGiftPurchaseAnnouncementRenderer: { header } }],
        ['redemption', { liveChatSponsorshipsGiftRedemptionAnnouncementRenderer: { message: { runs } } }],
        ['gift', { giftMessageViewModel: { text: { content: 'hello' } } }],
    ]) {
        const chat = parse(item);
        assert.equal(chat.kind, kind);
        assert.equal(chat.runs[0].text, 'hello');
    }
});

test('incremental timeline matches original search even after out-of-order entries', () => {
    const timeline = new ChatTimeline();
    assert.equal(timeline.findIndex(0), -1);
    const timestamps = [];
    for (const value of [10, 20, 20, 40, 15, 30]) {
        timestamps.push(value);
        timeline.add(value);
        for (let time = 0; time <= 50; time++) {
            const index = timestamps.findIndex(t => t >= time);
            assert.equal(timeline.findIndex(time), index < 0 ? timestamps.length - 1 : index);
        }
    }
});

test('timestamps support long streams', () => {
    assert.equal(prettyFormatTime(3661999), '01:01:01');
    assert.equal(prettyFormatTime(360000000), '100:00:00');
});
