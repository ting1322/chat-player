export type MessageRun =
    | { kind: 'text'; text: string }
    | { kind: 'emoji'; url: string };

interface Colors {
    headerBackground: number;
    headerText: number;
    bodyBackground: number;
    bodyText: number;
}

export type ChatMessage = {
    timeInMs: number;
    author: string;
} & (
    | { kind: 'text'; runs: MessageRun[]; member: boolean; moderator: boolean; badges: string[] }
    | { kind: 'paid' | 'membership'; amount: string; runs: MessageRun[]; colors?: Colors }
    | { kind: 'sticker'; amount: string; url: string; background: number; foreground: number }
    | { kind: 'redemption'; runs: MessageRun[] }
    | { kind: 'purchase' | 'gift'; runs: MessageRun[] }
);
