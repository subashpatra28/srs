export interface ActionCommentRequest {
    id: number;
}

type CommentResolver = (comment?: string) => void;

let nextId = 0;
let currentRequest: ActionCommentRequest | null = null;
const pendingResolvers: CommentResolver[] = [];
const listeners = new Set<() => void>();

const notifyListeners = (): void => {
    listeners.forEach((listener) => listener());
};

const showNextRequest = (): void => {
    if (currentRequest || pendingResolvers.length === 0) return;
    currentRequest = { id: ++nextId };
    notifyListeners();
};

export const requestActionComment = (): Promise<string | undefined> =>
    new Promise((resolve) => {
        pendingResolvers.push(resolve);
        showNextRequest();
    });

export const completeActionComment = (comment?: string): void => {
    if (!currentRequest) return;
    const resolve = pendingResolvers.shift();
    currentRequest = null;
    resolve?.(comment?.trim() || undefined);
    showNextRequest();
    notifyListeners();
};

export const subscribeActionComment = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const getActionCommentRequest = (): ActionCommentRequest | null => currentRequest;
