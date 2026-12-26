import { prettyFormatTime } from './strfmt';

export type Seek = (timeInMs: number) => void;

export function bindTime(element: HTMLElement, timeInMs: number, seek: Seek) {
    element.textContent = prettyFormatTime(timeInMs);
    element.setAttribute('time_in_ms', String(timeInMs));
    element.onclick = () => seek(timeInMs);
}

export function cloneTemplate(template: HTMLElement) {
    const node = template.cloneNode(true) as HTMLElement;
    node.removeAttribute('id');
    return node;
}

const chatTemplate = document.getElementById('live-chat-item-template')!;
const paidTemplate = document.getElementById('live-chat-sc-template')!;

export class LiveChatItem {
    readonly node = cloneTemplate(chatTemplate);
    readonly content = this.node.querySelector<HTMLElement>('.c_content')!;
    readonly name = this.node.querySelector<HTMLElement>('.c_name')!;
    readonly badges = this.node.querySelector<HTMLElement>('.c_badges')!;

    constructor(timeInMs: number, seek: Seek) {
        bindTime(this.node.querySelector('.c_time')!, timeInMs, seek);
    }
}

export class LiveChatSC {
    readonly node = cloneTemplate(paidTemplate);
    readonly header = this.node.querySelector<HTMLElement>('.header')!;
    readonly name = this.node.querySelector<HTMLElement>('.name')!;
    readonly paid = this.node.querySelector<HTMLElement>('.paid')!;
    readonly text = this.node.querySelector<HTMLElement>('.text')!;

    constructor(timeInMs: number, seek: Seek) {
        bindTime(this.node.querySelector('.c_time')!, timeInMs, seek);
    }

    setStickerMode() {
        this.node.className = 'live-chat-sticker';
    }

    setGiftMode() {
        this.node.className = 'live-chat-gift';
    }
}
