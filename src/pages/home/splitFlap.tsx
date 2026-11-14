import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { cn } from "../../lib/cn";
import { prefersReducedMotion } from "./useHomeMotion";

const CHARACTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?";

export type SplitFlapHandle = {
  show: (text: string, stagger?: number) => void;
};

type SplitFlapRowProps = {
  count: number;
  hot?: boolean;
};

class Flap {
  readonly el: HTMLDivElement;
  private top: HTMLElement;
  private bottom: HTMLElement;
  private leafTop: HTMLElement;
  private leafBottom: HTMLElement;
  private char = " ";
  private queue: string[] = [];
  private busy = false;
  private timer = 0;
  private disposed = false;

  constructor() {
    const el = document.createElement("div");
    el.className = "home-flap";
    el.innerHTML =
      '<span class="h t"><b></b></span><span class="h b"><b></b></span><span class="lf t"><b></b></span><span class="lf b"><b></b></span>';
    const [top, bottom, leafTop, leafBottom] = [...el.children];
    if (
      !(top instanceof HTMLElement) ||
      !(bottom instanceof HTMLElement) ||
      !(leafTop instanceof HTMLElement) ||
      !(leafBottom instanceof HTMLElement)
    ) {
      throw new Error("Split flap markup failed");
    }
    this.el = el;
    this.top = top;
    this.bottom = bottom;
    this.leafTop = leafTop;
    this.leafBottom = leafBottom;
  }

  dispose() {
    this.disposed = true;
    this.queue = [];
    window.clearTimeout(this.timer);
    for (const animation of this.el.getAnimations({ subtree: true })) animation.cancel();
  }

  set(next: string, delay = 0) {
    if (this.disposed) return;
    if (prefersReducedMotion()) {
      window.clearTimeout(this.timer);
      this.queue = [];
      this.setNow(next);
      return;
    }
    if (next === this.char && this.queue.length === 0) return;
    const steps = 2 + Math.floor(Math.random() * 5);
    const sequence: string[] = [];
    for (let index = 0; index < steps; index += 1) {
      sequence.push(CHARACTERS[1 + Math.floor(Math.random() * 26)] ?? "A");
    }
    sequence.push(next);
    this.queue = sequence;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.run(), delay);
  }

  private setNow(next: string) {
    this.char = next;
    this.write(this.top, next);
    this.write(this.bottom, next);
  }

  private write(part: HTMLElement, value: string) {
    const label = part.firstElementChild;
    if (label) label.textContent = value;
  }

  private async run() {
    if (this.busy || this.disposed) return;
    this.busy = true;
    while (this.queue.length > 0 && !this.disposed) {
      if (prefersReducedMotion()) {
        const last = this.queue[this.queue.length - 1];
        if (last) this.setNow(last);
        this.queue = [];
        break;
      }
      const next = this.queue.shift();
      if (next) await this.flip(next);
    }
    this.busy = false;
  }

  private async flip(next: string) {
    if (this.disposed) return;
    const previous = this.char;
    this.write(this.top, next);
    this.write(this.leafTop, previous);
    this.write(this.leafBottom, next);
    this.write(this.bottom, previous);
    this.leafTop.style.visibility = "visible";
    try {
      await this.leafTop.animate(
        [
          { transform: "rotateX(0deg)", filter: "brightness(1)" },
          { transform: "rotateX(-90deg)", filter: "brightness(0.5)" },
        ],
        { duration: 55, easing: "ease-in" },
      ).finished;
    } catch {
      return;
    }
    if (this.disposed) return;
    this.leafTop.style.visibility = "hidden";
    this.leafBottom.style.visibility = "visible";
    try {
      await this.leafBottom.animate(
        [
          { transform: "rotateX(90deg)", filter: "brightness(1.6)" },
          { transform: "rotateX(0deg)", filter: "brightness(1)" },
        ],
        { duration: 65, easing: "ease-out" },
      ).finished;
    } catch {
      return;
    }
    if (this.disposed) return;
    this.leafBottom.style.visibility = "hidden";
    this.write(this.bottom, next);
    this.char = next;
  }
}

export const SplitFlapRow = forwardRef<SplitFlapHandle, SplitFlapRowProps>(
  function SplitFlapRow({ count, hot }, ref) {
    const rowRef = useRef<HTMLDivElement>(null);
    const flapsRef = useRef<Flap[]>([]);

    useEffect(() => {
      const row = rowRef.current;
      if (!row) return;
      const flaps = Array.from({ length: count }, () => new Flap());
      for (const flap of flaps) row.appendChild(flap.el);
      flapsRef.current = flaps;
      return () => {
        for (const flap of flaps) flap.dispose();
        flapsRef.current = [];
        row.replaceChildren();
      };
    }, [count]);

    useImperativeHandle(
      ref,
      () => ({
        show(text: string, stagger = 45) {
          const padded = text.padEnd(count).slice(0, count);
          flapsRef.current.forEach((flap, index) => {
            flap.set(padded[index] ?? " ", index * stagger);
          });
        },
      }),
      [count],
    );

    return (
      <div ref={rowRef} className={cn("home-row", hot && "is-hot")} aria-hidden="true" />
    );
  },
);
