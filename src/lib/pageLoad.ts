let pending = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/** Count one foreground page load. The returned function drops it, once. */
export function startPageRequest(): () => void {
  pending += 1;
  emit();
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    pending -= 1;
    emit();
  };
}

export function pageOverlayHeld(): boolean {
  return pending > 0;
}

export function subscribePageOverlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
