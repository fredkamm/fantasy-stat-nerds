import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, watchPlayback, watchReducedMotion } from "./useHomeMotion";

const ITEMS = [
  "HEAD TO HEAD",
  "PLAYOFF HISTORY",
  "DRAFT BOARDS",
  "PICK LINEAGE",
  "LINEUP",
  "INJURIES",
  "WAIVERS",
  "PLAYOFF MACHINE",
  "GAMEDAY",
];

function RibbonHalf({ copy }: { copy: number }) {
  return (
    <span>
      {ITEMS.map((item) => (
        <span key={`${copy}-${item}`}>
          {item}
          <i>✦</i>
        </span>
      ))}
    </span>
  );
}

export function LedTicker() {
  const ref = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const ribbon = ref.current;
    if (!ribbon) return;
    let active = false;
    let reduced = prefersReducedMotion();
    const publish = () => setRunning(active && !reduced);
    const stopPlayback = watchPlayback(ribbon, (next) => {
      active = next;
      publish();
    });
    const stopReduced = watchReducedMotion((next) => {
      reduced = next;
      publish();
    });
    return () => {
      stopPlayback();
      stopReduced();
    };
  }, []);

  return (
    <div ref={ref} className="home-ribbon" aria-hidden="true">
      <div className={running ? "home-trk" : "home-trk is-paused"}>
        <RibbonHalf copy={0} />
        <RibbonHalf copy={1} />
      </div>
    </div>
  );
}
