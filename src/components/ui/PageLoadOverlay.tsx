import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pageOverlayHeld, subscribePageOverlay } from "../../lib/pageLoad";

const FADE_MS = 280;
const SHOW_DELAY_MS = 150;

export function PageLoadOverlay() {
  const held = useSyncExternalStore(subscribePageOverlay, pageOverlayHeld, () => false);
  const [present, setPresent] = useState(false);
  const heldRef = useRef(held);
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    heldRef.current = held;
  }, [held]);

  useEffect(() => {
    if (!held || present) return;
    const timer = window.setTimeout(() => setPresent(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [held, present]);

  useEffect(() => {
    if (held || !present) return;
    const node = nodeRef.current;
    let settled = false;
    const finish = () => {
      if (settled || heldRef.current) return;
      settled = true;
      setPresent(false);
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.target !== node || event.propertyName !== "opacity") return;
      finish();
    };
    node?.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(finish, FADE_MS);
    return () => {
      node?.removeEventListener("transitionend", onEnd);
      window.clearTimeout(timer);
    };
  }, [held, present]);

  if (!present) return null;

  return (
    <div
      ref={nodeRef}
      className={held ? "page-load-overlay" : "page-load-overlay is-leaving"}
      role="status"
      aria-live="polite"
      aria-busy={held}
    >
      <div className="page-load-ring" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
