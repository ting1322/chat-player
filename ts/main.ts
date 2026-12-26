import { parseChatLine } from './chat_parser';
import { renderMessage } from './chat_renderer';
import { attachChatSync } from './chat_sync';
import { attachFullpage } from './fullpage';
import { bindTime, cloneTemplate } from './html_template';
import { attachToggleThemeButton } from './theme_btn';

const FRAME_BUDGET_MS = 8;
const video = document.querySelector<HTMLVideoElement>('#video1')!;
const chat = document.getElementById('live-chat')!;
const syncOption = document.querySelector<HTMLInputElement>('#option-sync')!;

function seek(timeInMs: number) {
    video.currentTime = timeInMs / 1000;
}

function loadChat() {
    const timeline = attachChatSync(video, chat, syncOption);
    const lines = document.getElementById('live-chat-json-text')!.textContent.split(/\r?\n/);
    let index = 0;

    function loadBatch() {
        const deadline = performance.now() + FRAME_BUDGET_MS;
        const fragment = document.createDocumentFragment();
        do {
            const message = parseChatLine(lines[index++]);
            if (message) {
                fragment.append(renderMessage(message, seek));
                timeline.add(message.timeInMs);
            }
        } while (index < lines.length && performance.now() < deadline);
        chat.append(fragment);
        if (index < lines.length) requestAnimationFrame(loadBatch);
    }
    loadBatch();
}

function loadSetlist() {
    const text = document.getElementById('setlist-json-text')!.textContent;
    if (!text.trim()) return;
    let chapters: unknown;
    try {
        chapters = JSON.parse(text);
    } catch {
        console.warn('無法解析章節資料');
        return;
    }
    if (!Array.isArray(chapters)) return;
    const template = document.getElementById('timestamp-template')!;
    const container = document.getElementById('timestamp')!;
    for (const chapter of chapters) {
        if (!Number.isFinite(chapter?.time_in_ms) || typeof chapter.title !== 'string') continue;
        const node = cloneTemplate(template);
        bindTime(node.querySelector('.t_time')!, chapter.time_in_ms, seek);
        node.querySelector('.t_title')!.textContent = chapter.title;
        container.append(node);
    }
}

attachToggleThemeButton();
attachFullpage();
new ResizeObserver(() => {
    chat.style.height = Math.max(0, video.getBoundingClientRect().height - 5) + 'px';
}).observe(video);
loadSetlist();
loadChat();
