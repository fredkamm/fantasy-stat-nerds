import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { prefersReducedMotion, watchPlayback, watchReducedMotion } from "./useHomeMotion";

const WAIVER_TARGETS: Array<[string, number]> = [
  ["I. Breakout", 17],
  ["J. Sleeper", 9],
  ["K. Handcuff", 24],
];

const GAMEDAY_PLAYS: Array<[1 | 2, number, string, number]> = [
  [1, 6, "E. Mockman 12 yd TD", 71],
  [2, 3.2, "Opp WR 32 yd catch", 63],
  [1, 1.8, "B. Sample 18 yd run", 67],
  [2, 6.4, "Opp RB 4 yd TD", 52],
  [1, 4.1, "C. Demo 41 yd catch", 64],
];

const LINEUP_SLOTS = [
  { label: "QB", top: 0, bench: false },
  { label: "RB", top: 34, bench: false },
  { label: "WR", top: 68, bench: false },
  { label: "FLEX", top: 102, bench: false },
  { label: "BN", top: 146, bench: true },
];

const LINEUP_PLAYERS = [
  { name: "A. Example", points: "21.4", y: 0, slot: "" },
  { name: "B. Sample", points: "15.2", y: 34, slot: "" },
  { name: "C. Demo", points: "13.8", y: 68, slot: "" },
  { name: "D. Placeholder", points: "6.1", y: 102, slot: "flex" },
  { name: "E. Mockman", points: "14.7", y: 146, slot: "bench" },
];

function ToolTitle({ to, text }: { to: string; text: string }) {
  const words = text.split(" ");
  return (
    <h3>
      <Link to={to}>
        {words.map((word, index) => (
          <span className="home-w" key={`${word}-${index}`}>
            <span style={{ transitionDelay: `${index * 70}ms` }}>{word}</span>
          </span>
        ))}
      </Link>
    </h3>
  );
}

function DigitWheel() {
  return (
    <div className="home-dg">
      <div className="home-strip">
        {Array.from({ length: 30 }, (_, index) => (
          <span key={index}>{index % 10}</span>
        ))}
      </div>
    </div>
  );
}

function sleep(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(!signal.aborted);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function countTo(
  el: HTMLElement,
  from: number,
  to: number,
  ms: number,
  digits: number,
  signal: AbortSignal,
): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  if (prefersReducedMotion()) {
    el.textContent = to.toFixed(digits);
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const started = performance.now();
    let frame = 0;
    const finish = (ok: boolean) => {
      cancelAnimationFrame(frame);
      signal.removeEventListener("abort", onAbort);
      resolve(ok);
    };
    const onAbort = () => finish(false);
    signal.addEventListener("abort", onAbort);
    const step = (now: number) => {
      if (signal.aborted) return;
      const progress = Math.min(1, (now - started) / ms);
      const eased = 1 - (1 - progress) ** 3;
      el.textContent = (from + (to - from) * eased).toFixed(digits);
      if (progress < 1) frame = requestAnimationFrame(step);
      else finish(true);
    };
    frame = requestAnimationFrame(step);
  });
}

async function typeText(el: HTMLElement, text: string, signal: AbortSignal) {
  el.textContent = "";
  for (const char of text) {
    if (signal.aborted) return false;
    el.textContent += char;
    if (prefersReducedMotion()) continue;
    if (!(await sleep(22, signal))) return false;
  }
  return true;
}

async function runLineup(el: HTMLElement, signal: AbortSignal) {
  const flex = el.querySelector<HTMLElement>("[data-k=flex]");
  const bench = el.querySelector<HTMLElement>("[data-k=bench]");
  const total = el.querySelector<HTMLElement>(".home-tv");
  const delta = el.querySelector<HTMLElement>(".home-delta");
  if (!flex || !bench || !total || !delta) return;
  while (!signal.aborted) {
    flex.style.transform = "translateY(102px)";
    bench.style.transform = "translateY(146px)";
    flex.classList.remove("is-out", "is-up");
    bench.classList.remove("is-out", "is-up");
    delta.classList.remove("is-on");
    total.textContent = "56.5";
    if (!(await sleep(900, signal))) return;
    flex.classList.add("is-out");
    bench.classList.add("is-up");
    if (!(await sleep(700, signal))) return;
    flex.style.transform = "translateY(146px)";
    bench.style.transform = "translateY(102px)";
    if (!(await sleep(650, signal))) return;
    delta.classList.add("is-on");
    if (!(await countTo(total, 56.5, 65.1, 900, 1, signal))) return;
    if (!(await sleep(2200, signal))) return;
  }
}

async function runInjury(el: HTMLElement, signal: AbortSignal) {
  const badge = el.querySelector<HTMLElement>(".home-st8");
  const main = el.querySelector<HTMLElement>(".home-ip.is-main");
  const toast = el.querySelector<HTMLElement>(".home-toast");
  if (!badge || !main || !toast) return;
  while (!signal.aborted) {
    badge.classList.remove("is-flip");
    main.classList.remove("is-alert");
    toast.textContent = "";
    if (!(await sleep(1300, signal))) return;
    badge.classList.add("is-flip");
    main.classList.add("is-alert");
    if (!(await sleep(700, signal))) return;
    if (!(await typeText(toast, "> STATUS CHANGED. BENCH SWAP READY.", signal))) return;
    if (!(await sleep(2600, signal))) return;
  }
}

async function runWaiver(el: HTMLElement, signal: AbortSignal) {
  const strips = [...el.querySelectorAll<HTMLElement>(".home-strip")];
  const bar = el.querySelector<HTMLElement>(".home-budbar");
  const budget = el.querySelector<HTMLElement>(".home-bud-value");
  const name = el.querySelector<HTMLElement>(".home-wv-name");
  if (strips.length < 2 || !bar || !budget || !name) return;
  let index = 0;
  while (!signal.aborted) {
    const target = WAIVER_TARGETS[index % WAIVER_TARGETS.length];
    index += 1;
    if (!target) return;
    const [label, bid] = target;
    name.textContent = label;
    el.classList.remove("is-run");
    for (const strip of strips) {
      strip.style.transition = "none";
      strip.style.transform = "translateY(0)";
    }
    bar.style.transform = "scaleX(1)";
    budget.textContent = "$100 of $100";
    if (!(await sleep(500, signal))) return;
    el.classList.add("is-run");
    const digits = String(bid).padStart(2, "0");
    strips.forEach((strip, digitIndex) => {
      const digit = Number(digits[digitIndex] ?? "0");
      strip.style.transition = `transform ${1.3 + digitIndex * 0.5}s cubic-bezier(.2,.7,.1,1)`;
      strip.style.transform = `translateY(-${20 + digit}em)`;
    });
    bar.style.transform = `scaleX(${(100 - bid) / 100})`;
    budget.textContent = `$${100 - bid} of $100`;
    if (!(await sleep(3600, signal))) return;
  }
}

async function runPlayoff(el: HTMLElement, signal: AbortSignal) {
  for (const path of el.querySelectorAll<SVGPathElement>(".home-ln")) {
    path.style.setProperty("--l", String(path.getTotalLength()));
  }
  while (!signal.aborted) {
    el.classList.remove("is-run", "is-run2", "is-run3");
    if (!(await sleep(600, signal))) return;
    el.classList.add("is-run");
    if (!(await sleep(800, signal))) return;
    el.classList.add("is-run2");
    if (!(await sleep(700, signal))) return;
    el.classList.add("is-run3");
    if (!(await sleep(3000, signal))) return;
  }
}

async function runGameday(el: HTMLElement, signal: AbortSignal) {
  const you = el.querySelector<HTMLElement>(".home-gs-you");
  const opponent = el.querySelector<HTMLElement>(".home-gs-opp");
  const bar = el.querySelector<HTMLElement>(".home-wpb");
  const odds = el.querySelector<HTMLElement>(".home-wpv");
  const feed = el.querySelector<HTMLElement>(".home-feed");
  if (!you || !opponent || !bar || !odds || !feed) return;
  while (!signal.aborted) {
    let yours = 84.2;
    let theirs = 79.6;
    you.textContent = yours.toFixed(1);
    opponent.textContent = theirs.toFixed(1);
    feed.replaceChildren();
    bar.style.transform = "scaleX(0.58)";
    odds.textContent = "58%";
    if (!(await sleep(900, signal))) return;
    for (const [side, points, text, win] of GAMEDAY_PLAYS) {
      if (signal.aborted) return;
      const score = side === 1 ? you : opponent;
      const from = side === 1 ? yours : theirs;
      if (side === 1) yours += points;
      else theirs += points;
      void countTo(score, from, side === 1 ? yours : theirs, 700, 1, signal);
      score.classList.remove("is-pop");
      void score.offsetWidth;
      score.classList.add("is-pop");
      const row = document.createElement("div");
      const gain = document.createElement("b");
      gain.textContent = `+${points.toFixed(1)}`;
      row.append(gain, document.createTextNode(` ${text}`));
      feed.prepend(row);
      bar.style.transform = `scaleX(${win / 100})`;
      odds.textContent = `${win}%`;
      if (!(await sleep(1500, signal))) return;
    }
    if (!(await sleep(1500, signal))) return;
  }
}

function runDemo(kind: string, demo: HTMLElement, signal: AbortSignal) {
  if (kind === "lineup") return runLineup(demo, signal);
  if (kind === "injury") return runInjury(demo, signal);
  if (kind === "waiver") return runWaiver(demo, signal);
  if (kind === "playoff") return runPlayoff(demo, signal);
  if (kind === "gameday") return runGameday(demo, signal);
  return Promise.resolve();
}

function calm(tool: HTMLElement) {
  const demo = tool.querySelector<HTMLElement>(".home-demo");
  const kind = tool.dataset.demo;
  if (!demo || !kind) return;
  if (kind === "lineup") {
    const flex = demo.querySelector<HTMLElement>("[data-k=flex]");
    const bench = demo.querySelector<HTMLElement>("[data-k=bench]");
    const total = demo.querySelector<HTMLElement>(".home-tv");
    const delta = demo.querySelector<HTMLElement>(".home-delta");
    if (!flex || !bench || !total || !delta) return;
    flex.style.transform = "translateY(146px)";
    bench.style.transform = "translateY(102px)";
    bench.classList.add("is-up");
    total.textContent = "65.1";
    delta.classList.add("is-on");
    return;
  }
  if (kind === "injury") {
    demo.querySelector(".home-st8")?.classList.add("is-flip");
    const toast = demo.querySelector(".home-toast");
    if (toast) toast.textContent = "> STATUS CHANGED. BENCH SWAP READY.";
    return;
  }
  if (kind === "waiver") {
    const strips = [...demo.querySelectorAll<HTMLElement>(".home-strip")];
    const shown = "17";
    strips.forEach((strip, index) => {
      strip.style.transform = `translateY(-${20 + Number(shown[index] ?? "0")}em)`;
    });
    demo.classList.add("is-run");
    const bar = demo.querySelector<HTMLElement>(".home-budbar");
    const budget = demo.querySelector(".home-bud-value");
    if (bar) bar.style.transform = "scaleX(0.83)";
    if (budget) budget.textContent = "$83 of $100";
    return;
  }
  if (kind === "playoff") {
    for (const path of demo.querySelectorAll<SVGPathElement>(".home-ln")) {
      path.style.setProperty("--l", String(path.getTotalLength()));
    }
    demo.classList.add("is-run", "is-run2", "is-run3");
    return;
  }
  if (kind === "gameday") {
    const feed = demo.querySelector(".home-feed");
    const you = demo.querySelector(".home-gs-you");
    const bar = demo.querySelector<HTMLElement>(".home-wpb");
    const odds = demo.querySelector(".home-wpv");
    if (feed) {
      feed.replaceChildren();
      const row = document.createElement("div");
      const gain = document.createElement("b");
      gain.textContent = "+6.0";
      row.append(gain, document.createTextNode(" E. Mockman 12 yd TD"));
      feed.append(row);
    }
    if (you) you.textContent = "90.2";
    if (bar) bar.style.transform = "scaleX(0.71)";
    if (odds) odds.textContent = "71%";
  }
}

export function ToolPlaybook() {
  const sectionRef = useRef<HTMLElement>(null);
  const ghostRef = useRef<SVGPathElement>(null);
  const liveRef = useRef<SVGPathElement>(null);
  const nodesRef = useRef<SVGGElement>(null);
  const ballRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const ghost = ghostRef.current;
    const live = liveRef.current;
    const nodes = nodesRef.current;
    const ball = ballRef.current;
    if (!section || !ghost || !live || !nodes || !ball) return;

    let length = 0;
    let nodeY: number[] = [];
    let frame = 0;
    let visible = false;
    let disposed = false;

    const paint = () => {
      if (length === 0) return;
      const reduced = prefersReducedMotion();
      const rect = section.getBoundingClientRect();
      const viewHeight = window.innerHeight;
      const span = rect.height - viewHeight * 0.25;
      const progress = reduced
        ? 1
        : span <= 0
          ? 1
          : Math.min(1, Math.max(0, (viewHeight * 0.6 - rect.top) / span));
      live.style.strokeDashoffset = String(length * (1 - progress));
      const point = live.getPointAtLength(length * progress);
      const ahead = live.getPointAtLength(Math.min(length, length * progress + 2));
      const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
      ball.setAttribute("transform", `translate(${point.x},${point.y}) rotate(${angle})`);
      ball.style.visibility = "visible";
      nodes.querySelectorAll(".home-node").forEach((mark, index) => {
        mark.classList.toggle("is-on", point.y >= (nodeY[index] ?? 0) - 2);
      });
    };

    const build = () => {
      const head = section.querySelector<HTMLElement>(".home-sec-head");
      const tools = [...section.querySelectorAll<HTMLElement>(".home-tool")];
      if (!head || tools.length === 0) return;
      const mobile = section.clientWidth < 900;
      const rx = mobile ? 14 : section.clientWidth / 2;
      const points: Array<[number, number]> = [
        [rx, mobile ? head.offsetTop - 30 : head.offsetTop + head.offsetHeight + 24],
      ];
      const marks: number[] = [];
      for (const tool of tools) {
        const y = tool.offsetTop + (mobile ? 36 : tool.offsetHeight / 2);
        points.push([rx, y]);
        marks.push(y);
      }
      const first = points[0];
      if (!first) return;
      let path = `M${first[0]} ${first[1]}`;
      for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1];
        const current = points[index];
        if (!previous || !current) continue;
        const [x0, y0] = previous;
        const [x1, y1] = current;
        const direction = index % 2 ? 1 : -1;
        const cut = mobile ? 10 : 70;
        const mid = y0 + (y1 - y0) * 0.45;
        const bend = mobile ? 20 : 60;
        path += ` L${x0} ${mid - bend} L${x0 + direction * cut} ${mid} L${x1} ${mid + bend} L${x1} ${y1}`;
      }
      const last = points[points.length - 1];
      if (last) path += ` L${last[0]} ${last[1] + (mobile ? 60 : 120)}`;
      ghost.setAttribute("d", path);
      live.setAttribute("d", path);
      length = live.getTotalLength();
      live.style.strokeDasharray = String(length);
      nodeY = marks;
      nodes.replaceChildren();
      const svgNs = "http://www.w3.org/2000/svg";
      marks.forEach((y, index) => {
        const group = document.createElementNS(svgNs, "g");
        group.setAttribute("class", "home-node");
        group.setAttribute("transform", `translate(${rx},${y})`);
        const circle = document.createElementNS(svgNs, "circle");
        circle.setAttribute("r", mobile ? "11" : "16");
        const text = document.createElementNS(svgNs, "text");
        text.textContent = index % 2 ? "O" : "X";
        group.append(circle, text);
        nodes.append(group);
      });
      paint();
    };

    const schedule = () => {
      if (frame || disposed) return;
      if (!visible && !prefersReducedMotion()) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!disposed) paint();
      });
    };

    const resizeObserver = new ResizeObserver(() => build());
    resizeObserver.observe(section);
    const stopPlayback = watchPlayback(section, (active) => {
      visible = active;
      if (active || prefersReducedMotion()) schedule();
    });
    const onScroll = () => schedule();
    window.addEventListener("scroll", onScroll, { passive: true });
    const stopReduced = watchReducedMotion(() => build());
    void document.fonts.ready.then(() => {
      if (!disposed) build();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      stopPlayback();
      stopReduced();
      window.removeEventListener("scroll", onScroll);
      nodes.replaceChildren();
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const tools = [...section.querySelectorAll<HTMLElement>(".home-tool")];
    const running = new Map<HTMLElement, AbortController>();
    let measureFrame = 0;

    const stop = (tool: HTMLElement) => {
      running.get(tool)?.abort();
      running.delete(tool);
    };

    const start = (tool: HTMLElement) => {
      const demo = tool.querySelector<HTMLElement>(".home-demo");
      const kind = tool.dataset.demo;
      if (!demo || !kind) return;
      if (prefersReducedMotion() || document.hidden) {
        stop(tool);
        if (prefersReducedMotion()) calm(tool);
        return;
      }
      if (running.has(tool)) return;
      const controller = new AbortController();
      running.set(tool, controller);
      void runDemo(kind, demo, controller.signal);
    };

    measureFrame = requestAnimationFrame(() => {
      for (const path of section.querySelectorAll<SVGPathElement>(".home-ln")) {
        path.style.setProperty("--l", String(path.getTotalLength()));
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!(entry.target instanceof HTMLElement)) continue;
          const tool = entry.target;
          if (entry.isIntersecting) {
            tool.classList.add("is-in");
            start(tool);
          } else {
            stop(tool);
          }
        }
      },
      { threshold: 0.3 },
    );
    for (const tool of tools) observer.observe(tool);

    const onVisibility = () => {
      for (const tool of tools) {
        if (document.hidden) stop(tool);
        else if (tool.classList.contains("is-in")) start(tool);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    const stopReduced = watchReducedMotion(() => {
      for (const tool of tools) {
        stop(tool);
        if (tool.classList.contains("is-in")) start(tool);
      }
    });

    return () => {
      cancelAnimationFrame(measureFrame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      stopReduced();
      for (const tool of tools) stop(tool);
    };
  }, []);

  return (
    <section className="home-tools" id="playbook" ref={sectionRef}>
      <svg className="home-route" aria-hidden="true">
        <path ref={ghostRef} className="home-ghost" />
        <path ref={liveRef} className="home-live-route" />
        <g ref={nodesRef} />
        <g ref={ballRef} className="home-ball">
          <ellipse
            rx="9"
            ry="6"
            fill="#8a5a3c"
            stroke="var(--text-primary)"
            strokeWidth="1"
          />
          <path d="M-4 0h8M-2-2v4M0-2v4M2-2v4" stroke="#fff" strokeWidth="1" />
        </g>
      </svg>

      <div className="home-sec-head">
        <div className="home-kick">THE PLAYBOOK</div>
        <h2>
          Five tools.
          <br />
          <span>Zero guessing.</span>
        </h2>
        <p>Every tool runs on your real Sleeper rosters.</p>
      </div>

      <article className="home-tool" data-demo="lineup">
        <div className="home-copy">
          <div className="home-num">01</div>
          <div className="home-tag">LINEUP</div>
          <ToolTitle to="/tools/lineup" text="Start the right guys." />
          <p className="home-cp">
            Projections, matchups and injury news folded into one call per slot. You see
            the swap and what it&apos;s worth.
          </p>
        </div>
        <div className="home-demo" aria-hidden="true">
          <div className="home-dlab">
            <span>OPTIMAL LINEUP</span>
            <b>EXAMPLE</b>
          </div>
          <div className="home-lu">
            <div className="home-slots">
              {LINEUP_SLOTS.map((slot) => (
                <div
                  key={slot.label}
                  className={slot.bench ? "home-slot is-bench" : "home-slot"}
                  style={{ top: slot.top }}
                >
                  {slot.label}
                </div>
              ))}
            </div>
            <div className="home-pls">
              <div className="home-divl" />
              {LINEUP_PLAYERS.map((player) => (
                <div
                  key={player.name}
                  className="home-pl"
                  data-k={player.slot || undefined}
                  style={{ transform: `translateY(${player.y}px)` }}
                >
                  {player.name}
                  <small>{player.points}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="home-tot">
            <span>PROJECTED</span>
            <span>
              <b className="home-tv">56.5</b>
              <span className="home-delta">+8.6</span>
            </span>
          </div>
        </div>
      </article>

      <article className="home-tool" data-demo="injury">
        <div className="home-copy">
          <div className="home-num">02</div>
          <div className="home-tag">INJURIES</div>
          <ToolTitle to="/tools/injuries" text="Know before kickoff." />
          <p className="home-cp">
            Status changes across every roster you own, flagged the second they hit, with
            the bench swap ready.
          </p>
        </div>
        <div className="home-demo" aria-hidden="true">
          <div className="home-dlab">
            <span>INJURY WATCH</span>
            <b>EXAMPLE</b>
          </div>
          <div className="home-inj">
            <div className="home-ip is-main">
              <div className="home-ph">FH</div>
              <div className="home-nm">
                <b>F. Hamstring</b>
                <small>WR · STARTING IN 2 LEAGUES</small>
              </div>
              <div className="home-st8">
                <div className="home-face is-q">Q</div>
                <div className="home-face is-o">OUT</div>
                <div className="home-ring" />
              </div>
            </div>
            <div className="home-ip is-sm">
              <div className="home-ph">GA</div>
              <div className="home-nm">
                <b>G. Ankle</b>
                <small>RB · BENCH</small>
              </div>
              <span className="home-badge is-doubtful">D</span>
            </div>
            <div className="home-ip is-sm">
              <div className="home-ph">HK</div>
              <div className="home-nm">
                <b>H. Knee</b>
                <small>TE · STARTING</small>
              </div>
              <span className="home-badge is-active">ACT</span>
            </div>
            <div className="home-toast" />
          </div>
        </div>
      </article>

      <article className="home-tool" data-demo="waiver">
        <div className="home-copy">
          <div className="home-num">03</div>
          <div className="home-tag">WAIVERS</div>
          <ToolTitle to="/tools/waivers" text="Bid like you mean it." />
          <p className="home-cp">
            Ranked adds for your roster and a FAAB number that weighs your budget against
            what your leaguemates need.
          </p>
        </div>
        <div className="home-demo home-wv" aria-hidden="true">
          <div className="home-dlab">
            <span>WAIVER ASSISTANT</span>
            <b>EXAMPLE</b>
          </div>
          <div className="home-who">
            <div>
              <b className="home-wv-name">I. Breakout</b>
              <small>RB · ADD TARGET #1</small>
            </div>
            <svg className="home-trend" viewBox="0 0 84 34" aria-hidden="true">
              <path d="M2 30 L16 26 L28 28 L42 18 L56 20 L70 8 L82 4" />
            </svg>
          </div>
          <div className="home-odo">
            <span className="home-cur">$</span>
            <DigitWheel />
            <DigitWheel />
          </div>
          <div className="home-odo-label">SUGGESTED BID</div>
          <div className="home-bud">
            <span>BUDGET LEFT</span>
            <span className="home-bud-value">$100 of $100</span>
          </div>
          <div className="home-bar2">
            <i className="home-budbar" />
          </div>
        </div>
      </article>

      <article className="home-tool" data-demo="playoff">
        <div className="home-copy">
          <div className="home-num">04</div>
          <div className="home-tag">PLAYOFF MACHINE</div>
          <ToolTitle to="/tools/playoff-machine" text="Run every what if." />
          <p className="home-cp">
            Pick the winners for the weeks left and watch seeds, byes and clinches settle
            in real time.
          </p>
        </div>
        <div className="home-demo home-br" aria-hidden="true">
          <div className="home-dlab">
            <span>BRACKET SIM</span>
            <b>EXAMPLE</b>
          </div>
          <div className="home-bwrap">
            <svg viewBox="0 0 320 176">
              <g>
                <rect x="0" y="4" width="110" height="26" rx="5" />
                <text className="home-sd" x="8" y="17">
                  1
                </text>
                <text x="22" y="17">
                  Team Alpha
                </text>
              </g>
              <g>
                <rect x="0" y="42" width="110" height="26" rx="5" />
                <text className="home-sd" x="8" y="55">
                  4
                </text>
                <text x="22" y="55">
                  Team Delta
                </text>
              </g>
              <g>
                <rect x="0" y="106" width="110" height="26" rx="5" />
                <text className="home-sd" x="8" y="119">
                  2
                </text>
                <text x="22" y="119">
                  Team Bravo
                </text>
              </g>
              <g>
                <rect x="0" y="144" width="110" height="26" rx="5" />
                <text className="home-sd" x="8" y="157">
                  3
                </text>
                <text x="22" y="157">
                  Team Charlie
                </text>
              </g>
              <path className="home-ln" d="M110 17H128V55H110M128 36H158" />
              <path className="home-ln" d="M110 119H128V157H110M128 138H158" />
              <g className="home-adv is-win">
                <rect x="158" y="23" width="104" height="26" rx="5" />
                <text x="168" y="36">
                  Team Alpha
                </text>
              </g>
              <g className="home-adv">
                <rect x="158" y="125" width="104" height="26" rx="5" />
                <text x="168" y="138">
                  Team Bravo
                </text>
              </g>
              <path className="home-ln" d="M262 36H284V138H262M284 87H312" />
            </svg>
            <div className="home-stamp">CLINCHED</div>
          </div>
        </div>
      </article>

      <article className="home-tool" data-demo="gameday">
        <div className="home-copy">
          <div className="home-num">05</div>
          <div className="home-tag">GAMEDAY</div>
          <ToolTitle to="/tools/gameday" text="Sweat it live." />
          <p className="home-cp">
            Every matchup you have going, scores moving as plays land, with win odds that
            swing when they do.
          </p>
        </div>
        <div className="home-demo home-gd" aria-hidden="true">
          <div className="home-dlab">
            <span>LIVE MATCHUP</span>
            <b>EXAMPLE</b>
          </div>
          <div className="home-sc">
            <div className="home-tm">
              <small>YOU</small>
              <b className="home-gs-you">84.2</b>
            </div>
            <div className="home-vs">VS</div>
            <div className="home-tm">
              <small>OPPONENT</small>
              <b className="home-gs-opp">79.6</b>
            </div>
          </div>
          <div className="home-wp">
            <div className="home-lbls">
              <span>
                WIN ODDS <b className="home-wpv">58%</b>
              </span>
              <span>EXAMPLE NUMBERS</span>
            </div>
            <div className="home-trackb">
              <i className="home-wpb" />
            </div>
          </div>
          <div className="home-feed" />
        </div>
      </article>
    </section>
  );
}
