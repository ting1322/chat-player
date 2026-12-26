const SYNC_INTERVAL_MS = 500;
const BOTTOM_MARGIN_PX = 100;

export class ChatTimeline {
    private readonly times: number[] = [];
    private sorted = true;

    add(timeInMs: number) {
        const { times } = this;
        if (times.length && timeInMs < times[times.length - 1]) this.sorted = false;
        times.push(timeInMs);
    }

    // 保留原本的順序，找第一筆時間大於或等於播放位置的留言。
    findIndex(timeInMs: number): number {
        const { times } = this;
        if (!this.sorted) {
            const index = times.findIndex(time => time >= timeInMs);
            return index < 0 ? times.length - 1 : index;
        }
        let left = 0;
        let right = times.length;
        while (left < right) {
            const mid = Math.floor((left + right) / 2);
            if (times[mid] < timeInMs) left = mid + 1;
            else right = mid;
        }
        return Math.min(left, times.length - 1);
    }
}

export function attachChatSync(video: HTMLVideoElement, chat: HTMLElement, enabled: HTMLInputElement) {
    const timeline = new ChatTimeline();
    let lastIndex = -1;

    function sync(force = false) {
        if (!enabled.checked || !chat.clientHeight) return;
        const index = timeline.findIndex(video.currentTime * 1000);
        if (index < 0 || (!force && index === lastIndex)) return;
        const row = chat.children[index];
        if (!row) return;
        lastIndex = index;
        const offset = row.getBoundingClientRect().top - chat.getBoundingClientRect().bottom;
        chat.scrollTo({ top: chat.scrollTop + offset + BOTTOM_MARGIN_PX, behavior: 'smooth' });
    }

    video.addEventListener('seeked', () => sync(true));
    enabled.addEventListener('change', () => sync(true));
    new ResizeObserver(() => { lastIndex = -1; }).observe(chat);
    setInterval(() => {
        if (!video.paused) sync();
    }, SYNC_INTERVAL_MS);
    return timeline;
}
