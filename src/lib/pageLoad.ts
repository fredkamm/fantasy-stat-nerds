let pending = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export type PageRequest = {
  signal: AbortSignal;
  /** Drop this request from the overlay count. Safe to call more than once. */
  finish: () => void;
  abort: () => void;
};

/** Count one page request toward the overlay. The caller aborts it from effect cleanup. */
export function trackPageRequest(): PageRequest {
  const controller = new AbortController();
  pending += 1;
  emit();
  let open = true;
  const finish = () => {
    if (!open) return;
    open = false;
    pending -= 1;
    emit();
  };
  controller.signal.addEventListener("abort", finish);
  return {
    signal: controller.signal,
    finish,
    abort: () => controller.abort(),
  };
}

export function isPageAbort(error: unknown): boolean {
  if (error instanceof DOMException) return error.name === "AbortError";
  return error instanceof Error && error.name === "AbortError";
}

export function pageOverlayHeld(): boolean {
  return pending > 0;
}

export function subscribePageOverlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let covering = false;
const coverListeners = new Set<() => void>();

function emitCover() {
  for (const listener of coverListeners) listener();
}

export function setPageOverlayCovering(on: boolean) {
  if (covering === on) return;
  covering = on;
  emitCover();
}

export function pageOverlayCovering(): boolean {
  return covering;
}

export function subscribePageOverlayCover(listener: () => void): () => void {
  coverListeners.add(listener);
  return () => coverListeners.delete(listener);
}
