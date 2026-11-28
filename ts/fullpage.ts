// 滿版顯示
//
// 影片填滿視窗左側（保持比例、自動置中），聊天室固定在右側，適合直立影片與縱向螢幕。
// - F2：切換 滿版 / 一般顯示（選擇記在 localStorage）
// - H ：顯示 / 隱藏聊天室（僅滿版時；隱藏後右上角有按鈕可叫回）
// - 聊天室寬度 = 視窗寬度 × 比例（預設 20%），限制在 300～600px，且不超過視窗 70%
// - 拖曳聊天室左緣可調整寬度，放開後換算成比例記在 localStorage（換螢幕也適用）
//
// 版面完全由 css 的 html.fullpage 控制；聊天室、時間軸、選項三個區塊在滿版時
// 移到右側的 #side-panel，離開滿版時放回原位。main.ts 都是用 id 取得元素，
// 移動 DOM 位置不影響聊天室同步。main.ts 的 resizeChatDiv() 會以 inline style
// 設定聊天室高度，滿版時由 css 的 !important 蓋過。

const KEY_FULLPAGE = 'chatplayer-fullpage';
const KEY_CHAT_RATIO = 'chatplayer-chat-ratio';
const DEFAULT_RATIO = 20;   // 聊天室寬度佔視窗寬度的百分比
const CHAT_MIN_WIDTH = 300; // px
const CHAT_MAX_WIDTH = 600; // px

// 以 file:// 開啟時部分瀏覽器設定會讓 localStorage 拋出例外，讀寫失敗時當作沒有設定
function storageGet(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return null;
    }
}

function storageSet(key: string, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        // ignore
    }
}

function clampChatWidth(width: number): number {
    const w = Math.min(Math.max(width, CHAT_MIN_WIDTH), CHAT_MAX_WIDTH);
    return Math.min(w, Math.round(window.innerWidth * 0.7)); // 視窗過窄時仍保留影片空間
}

function chatWidth(): number {
    const ratio = parseFloat(storageGet(KEY_CHAT_RATIO) || '') || DEFAULT_RATIO;
    return clampChatWidth(Math.round(window.innerWidth * ratio / 100));
}

interface HomePosition {
    node: HTMLElement;
    parent: Node;
    next: Node | null;
}

export function attachFullpage() {
    const root = document.documentElement;
    const chat = document.getElementById('live-chat');
    const timestamp = document.getElementById('timestamp');
    const option = document.getElementById('option');
    const btnFullpage = <HTMLButtonElement>document.getElementById('option-fullpage');
    const btnToggleChat = <HTMLButtonElement>document.getElementById('option-toggle-chat');
    if (!chat || !option || !btnFullpage || !btnToggleChat)
        return;

    let fullpage = storageGet(KEY_FULLPAGE) !== '0'; // 預設滿版
    let chatHidden = false;

    // 記住三個區塊原本的位置，離開滿版時放回去
    const movable = [chat, timestamp, option].filter((n): n is HTMLElement => n != null);
    const homes: HomePosition[] = movable.map(n => ({ node: n, parent: n.parentNode!, next: n.nextSibling }));

    const side = document.createElement('div');
    side.id = 'side-panel';
    document.body.appendChild(side);

    const showChatButton = document.createElement('button');
    showChatButton.type = 'button';
    showChatButton.id = 'show-chat-btn';
    showChatButton.textContent = '顯示聊天室 (H)';
    document.body.appendChild(showChatButton);

    const resizer = document.createElement('div');
    resizer.id = 'chat-resizer';
    resizer.title = '拖曳調整聊天室寬度';
    document.body.appendChild(resizer);

    // 讓 main.ts 的 resizeChatDiv() 重新計算聊天室高度（一般顯示時需要）
    function fireResize() {
        window.dispatchEvent(new Event('resize'));
    }

    function apply() {
        root.classList.toggle('fullpage', fullpage);
        root.classList.toggle('fullpage-nochat', fullpage && chatHidden);
        root.style.setProperty('--chat-width', (fullpage && !chatHidden ? chatWidth() : 0) + 'px');
        if (fullpage) {
            for (const n of movable)
                side.appendChild(n);
            window.scrollTo(0, 0);
        } else {
            // 反向放回，確保參考的 nextSibling 已經在原位
            for (let i = homes.length - 1; i >= 0; i--) {
                const h = homes[i];
                if (h.node.parentNode === side) {
                    const next = h.next && h.next.parentNode === h.parent ? h.next : null;
                    h.parent.insertBefore(h.node, next);
                }
            }
        }
        btnFullpage.textContent = fullpage ? '一般顯示 (F2)' : '滿版顯示 (F2)';
        btnToggleChat.style.display = fullpage ? '' : 'none';
        fireResize();
        setTimeout(fireResize, 300);
    }

    function toggleFullpage() {
        fullpage = !fullpage;
        storageSet(KEY_FULLPAGE, fullpage ? '1' : '0');
        apply();
    }

    function toggleChat() {
        if (!fullpage)
            return;
        chatHidden = !chatHidden;
        apply();
    }

    btnFullpage.addEventListener('click', toggleFullpage);
    btnToggleChat.addEventListener('click', toggleChat);
    showChatButton.addEventListener('click', toggleChat);

    document.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.ctrlKey || e.altKey || e.metaKey)
            return;
        const tag = (<HTMLElement>e.target)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA')
            return;
        if (e.key === 'F2') {
            e.preventDefault();
            toggleFullpage();
        } else if (e.code === 'KeyH') {
            toggleChat();
        }
    });

    // 拖曳聊天室左緣調整寬度
    resizer.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        // 拖曳時蓋一層透明元素，避免滑鼠移到 video 上時事件被吃掉
        const overlay = document.createElement('div');
        overlay.id = 'chat-drag-overlay';
        document.body.appendChild(overlay);
        resizer.classList.add('dragging');
        let width = chatWidth();
        const move = (ev: PointerEvent) => {
            width = clampChatWidth(Math.round(window.innerWidth - ev.clientX));
            root.style.setProperty('--chat-width', width + 'px');
        };
        const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            overlay.remove();
            resizer.classList.remove('dragging');
            // 換算成比例後記住（取到小數一位），不同寬度的螢幕共用
            storageSet(KEY_CHAT_RATIO, String(Math.round(width / window.innerWidth * 1000) / 10));
            apply();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
    });

    // 視窗大小改變（或移到其他螢幕）時依比例重新計算聊天室寬度
    window.addEventListener('resize', () => {
        if (fullpage && !chatHidden && !resizer.classList.contains('dragging'))
            root.style.setProperty('--chat-width', chatWidth() + 'px');
    });

    apply();
}
