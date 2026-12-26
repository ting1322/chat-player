import type { ChatMessage, MessageRun } from './chat_types';
import { LiveChatItem, LiveChatSC } from './html_template';

function appendImage(container: HTMLElement, url: string, className = '') {
    if (!url) return;
    const image = document.createElement('img');
    image.src = url;
    image.className = className;
    container.append(image);
}

function appendRuns(container: HTMLElement, runs: MessageRun[]) {
    for (const run of runs) {
        if (run.kind === 'text') container.append(run.text);
        else appendImage(container, run.url, 'emoji');
    }
}

function toColor(argb: number) {
    const red = (argb >>> 16) & 255;
    const green = (argb >>> 8) & 255;
    return `rgba(${red}, ${green}, ${argb & 255}, ${(argb >>> 24) / 255})`;
}

export function renderMessage(message: ChatMessage, seek: (timeInMs: number) => void) {
    const { timeInMs, author } = message;
    if (message.kind === 'text' || message.kind === 'redemption') {
        const row = new LiveChatItem(timeInMs, seek);
        row.name.textContent = author;
        row.content.replaceChildren();
        appendRuns(row.content, message.runs);
        if (message.kind === 'redemption') {
            row.content.classList.add('gray');
        } else {
            row.name.classList.toggle('member', message.member);
            row.badges.classList.toggle('member', message.member);
            row.name.classList.toggle('moderator', message.moderator);
            for (const url of message.badges) appendImage(row.badges, url);
        }
        return row.node;
    }

    const row = new LiveChatSC(timeInMs, seek);
    row.name.textContent = author;
    row.paid.textContent = 'amount' in message ? message.amount : '';
    switch (message.kind) {
        case 'paid':
        case 'membership': {
            const { colors } = message;
            row.header.style.backgroundColor = colors ? toColor(colors.headerBackground) : 'rgb(10, 128, 67)';
            row.header.style.color = colors ? toColor(colors.headerText) : 'black';
            row.text.style.backgroundColor = colors ? toColor(colors.bodyBackground) : 'rgb(15, 157, 88)';
            row.text.style.color = colors ? toColor(colors.bodyText) : 'black';
            appendRuns(row.text, message.runs);
            break;
        }
        case 'sticker':
            row.setStickerMode();
            for (const element of [row.header, row.text]) {
                element.style.backgroundColor = toColor(message.background);
                element.style.color = toColor(message.foreground);
            }
            appendImage(row.text, message.url, 'sticker');
            break;
        case 'purchase':
            row.header.style.backgroundColor = 'rgb(10, 128, 67)';
            row.header.style.color = 'black';
            appendRuns(row.paid, message.runs);
            break;
        case 'gift':
            row.setGiftMode();
            appendRuns(row.text, message.runs);
            break;
    }
    return row.node;
}
