import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { ArrowRight, ArrowUp } from "lucide-react";
import { Link } from "react-router";
import type { DiscoveryLeagueCard, DiscoveryUser } from "../../../shared/api/discovery";
import { LeagueNotes, NoNflLeagues } from "../../components/discovery/discoveryList";
import { cn } from "../../lib/cn";
import { BigBoard } from "./BigBoard";
import { FieldCanvas } from "./FieldCanvas";
import { LedTicker } from "./LedTicker";
import { SplitFlapRow, type SplitFlapHandle } from "./splitFlap";
import { prefersReducedMotion, watchPlayback, watchReducedMotion } from "./useHomeMotion";

const CYCLE_WORDS = ["LEAGUE.", "SEASON.", "TRADE.", "RIVALRY.", "DRAFT.", "SUNDAY."];

export type BoardPhase = "idle" | "pulling" | "found";

type HeroSectionProps = {
  username: string;
  onUsername: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending: boolean;
  fieldError?: string;
  formError?: string;
  phase: BoardPhase;
  foundCount: number;
  leagues: DiscoveryLeagueCard[] | null;
  notes: string[];
  dealKey: number;
  user: DiscoveryUser | null;
};

function foundLabel(count: number): string {
  if (count > 99) return "FOUND";
  return `FOUND ${count}`;
}

function randomFlaps(): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return Array.from(
    { length: 8 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? "A",
  ).join("");
}

export function HeroSection({
  username,
  onUsername,
  onSubmit,
  pending,
  fieldError,
  formError,
  phase,
  foundCount,
  leagues,
  notes,
  dealKey,
  user,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const dollyRef = useRef(0);
  const topRef = useRef<SplitFlapHandle>(null);
  const bottomRef = useRef<SplitFlapHandle>(null);
  const [boardNode, setBoardNode] = useState<HTMLDivElement | null>(null);
  const [stripNode, setStripNode] = useState<HTMLDivElement | null>(null);
  const setBoard = useCallback((node: HTMLDivElement | null) => {
    boardRef.current = node;
    setBoardNode((current) => (current === node ? current : node));
  }, []);
  const setStrip = useCallback((node: HTMLDivElement | null) => {
    setStripNode((current) => (current === node ? current : node));
  }, []);
  const [reduced, setReduced] = useState(prefersReducedMotion);
  const [reopenKey, setReopenKey] = useState<number | null>(null);
  const [foldedKey, setFoldedKey] = useState<number | null>(null);
  const [armedKey, setArmedKey] = useState<number | null>(null);
  const [fromHeight, setFromHeight] = useState(0);
  const describedBy = [
    fieldError ? "username-error" : "",
    formError ? "username-form-error" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const hasLeagues = (leagues?.length ?? 0) > 0;
  const boardOn = phase === "found" && hasLeagues && reopenKey !== dealKey;
  const folded = boardOn && (reduced || foldedKey === dealKey);
  const showBoard = boardOn && (reduced || armedKey === dealKey);

  useLayoutEffect(() => {
    const input = document.getElementById("sleeper-username");
    if (!(input instanceof HTMLInputElement)) return;
    input.focus({ preventScroll: true });
  }, []);

  useEffect(() => watchReducedMotion(setReduced), []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let timer = 0;
    let wordIndex = 0;
    let playing = false;

    const stopCycle = () => {
      playing = false;
      window.clearTimeout(timer);
    };

    const startCycle = () => {
      if (playing) return;
      playing = true;
      const tick = () => {
        if (!playing) return;
        bottomRef.current?.show(CYCLE_WORDS[wordIndex % CYCLE_WORDS.length] ?? "LEAGUE.");
        wordIndex += 1;
        timer = window.setTimeout(tick, 2600);
      };
      timer = window.setTimeout(tick, prefersReducedMotion() ? 0 : 450);
    };

    if (phase === "pulling") {
      stopCycle();
      topRef.current?.show("FINDING", 30);
      bottomRef.current?.show("LEAGUES.", 30);
    } else if (boardOn && !reduced) {
      stopCycle();
    } else if (phase === "found") {
      stopCycle();
      topRef.current?.show(foundLabel(foundCount), 30);
      bottomRef.current?.show("LEAGUES.", 30);
    } else {
      const stagger = prefersReducedMotion() ? 0 : 60;
      topRef.current?.show("EVERY", stagger);
      bottomRef.current?.show("LEAGUE.", stagger);
    }

    const stopWatch = watchPlayback(hero, (active) => {
      if (phase !== "idle") return;
      if (active) startCycle();
      else stopCycle();
    });

    return () => {
      stopCycle();
      stopWatch();
    };
  }, [boardOn, foundCount, phase, reduced]);

  useLayoutEffect(() => {
    if (!boardOn) {
      dollyRef.current = 0;
      return;
    }
    const hero = heroRef.current;
    const board = boardRef.current;
    if (!hero || !board) return;

    if (reduced) {
      dollyRef.current = 0;
      const strip = hero.querySelector<HTMLElement>(".home-idn");
      const fade = strip?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 350,
        easing: "ease",
        fill: "both",
      });
      return () => fade?.cancel();
    }

    let stopped = false;
    const timers = new Set<number>();
    const animations: Animation[] = [];
    let frame = 0;
    const wait = (ms: number) =>
      new Promise<boolean>((resolve) => {
        const id = window.setTimeout(() => {
          timers.delete(id);
          resolve(!stopped);
        }, ms);
        timers.add(id);
      });

    topRef.current?.show(randomFlaps(), 22);
    bottomRef.current?.show(randomFlaps(), 22);

    const started = performance.now();
    const step = (now: number) => {
      if (stopped) return;
      const progress = Math.min(1, (now - started) / 1500);
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      dollyRef.current = eased * 0.16;
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    const lede = hero.querySelector<HTMLElement>(".home-lede");
    if (lede) {
      animations.push(
        lede.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200,
          fill: "forwards",
        }),
      );
      const collapse = window.setTimeout(() => {
        if (stopped) return;
        animations.push(
          lede.animate(
            [
              {
                height: `${lede.offsetHeight}px`,
                marginTop: "22px",
                opacity: 0,
                overflow: "hidden",
              },
              { height: "0px", marginTop: "0px", opacity: 0, overflow: "hidden" },
            ],
            { duration: 380, fill: "forwards" },
          ),
        );
      }, 160);
      timers.add(collapse);
    }

    for (const part of [
      hero.querySelector<HTMLElement>(".home-entry label"),
      hero.querySelector<HTMLElement>(".home-line"),
    ]) {
      if (!part) continue;
      animations.push(
        part.animate(
          [
            { transform: "scaleY(1)", opacity: 1 },
            { transform: "scaleY(0.2)", opacity: 0 },
          ],
          { duration: 220, easing: "ease-in", fill: "forwards" },
        ),
      );
    }

    const foldTimer = window.setTimeout(() => {
      if (!stopped) setFoldedKey(dealKey);
    }, 230);
    timers.add(foldTimer);

    void (async () => {
      if (!(await wait(330))) return;
      const rows = board.querySelector<HTMLElement>(".home-rows");
      if (rows) {
        animations.push(
          rows.animate(
            [
              { transform: "scaleY(1)", opacity: 1 },
              { transform: "scaleY(0)", opacity: 0 },
            ],
            { duration: 130, easing: "ease-in", fill: "forwards" },
          ),
        );
      }
      if (!(await wait(130))) return;
      if (stopped) return;
      setFromHeight(board.offsetHeight);
      setArmedKey(dealKey);
    })();

    return () => {
      stopped = true;
      dollyRef.current = 0;
      if (frame) cancelAnimationFrame(frame);
      for (const id of timers) window.clearTimeout(id);
      for (const animation of animations) animation.cancel();
    };
  }, [boardOn, dealKey, reduced]);

  const dealt = phase === "found";

  return (
    <section
      ref={heroRef}
      className={cn(
        "home-hero",
        dealt && "is-dealt",
        folded && "is-folded",
        showBoard && "is-board",
      )}
    >
      <FieldCanvas heroRef={heroRef} boardRef={boardRef} dollyRef={dollyRef} />
      <div ref={setStrip} className={cn("home-idn-slot", showBoard && "is-on")} />
      <div className={cn("home-board", showBoard && "is-res")} ref={setBoard}>
        <div className="home-bolts" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="home-rows">
          <SplitFlapRow ref={topRef} count={8} />
          <SplitFlapRow ref={bottomRef} count={8} hot />
        </div>
        <h1 className="sr-only">Every league. Every season. Every trade.</h1>
      </div>

      <p className="home-lede">
        <strong>Your league's history, by the numbers.</strong> Head to head records,
        playoff runs, drafts and pick lineage. History needs no account.
      </p>

      <form className="home-entry" onSubmit={onSubmit} noValidate aria-busy={pending}>
        <label htmlFor="sleeper-username">ENTER SLEEPER USERNAME</label>
        <div className={cn("home-line", fieldError && "is-shake")}>
          <span className="home-pr" aria-hidden="true">
            &gt;
          </span>
          <div className="home-fw">
            <input
              id="sleeper-username"
              name="username"
              value={username}
              placeholder=" "
              maxLength={40}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={pending}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={describedBy || undefined}
              onChange={(event) => onUsername(event.target.value)}
            />
            <div className="home-ov" aria-hidden="true">
              <span className="home-mir">{username}</span>
              <span className="home-car" />
              {username ? null : <span className="home-ph">username</span>}
            </div>
          </div>
          <button className="home-go" type="submit" disabled={pending}>
            {pending ? "Finding…" : "FIND LEAGUES"}
            <ArrowRight aria-hidden className="size-3.5" />
          </button>
        </div>
        {fieldError ? (
          <p id="username-error" className="home-field-error" role="alert">
            {fieldError}
          </p>
        ) : null}
        {formError ? (
          <p id="username-form-error" className="home-form-error" role="alert">
            {formError}
          </p>
        ) : null}
      </form>

      {showBoard && leagues && user && boardNode ? (
        <BigBoard
          key={dealKey}
          host={boardNode}
          stripHost={stripNode}
          user={user}
          leagues={leagues}
          introduce={!reduced}
          fromHeight={reduced ? 0 : fromHeight}
          onChange={() => {
            dollyRef.current = 0;
            setReopenKey(dealKey);
            window.requestAnimationFrame(() => {
              const input = document.getElementById("sleeper-username");
              if (input instanceof HTMLInputElement) input.focus();
            });
          }}
        />
      ) : null}
      {dealt && leagues && leagues.length === 0 ? (
        <div className="home-follow">
          <NoNflLeagues />
        </div>
      ) : null}
      {dealt && user ? (
        <div className="home-follow">
          <LeagueNotes notes={notes} className="home-notes" />
          <Link to={`/users/${encodeURIComponent(user.managerId)}`}>Full profile</Link>
        </div>
      ) : null}

      <div className="home-cue" aria-hidden="true">
        SCROLL
        <i />
      </div>
      <LedTicker />
    </section>
  );
}

export function FinaleSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<SplitFlapHandle>(null);
  const focusTimer = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let timer = 0;
    let done = false;
    let playing = false;
    const show = (text: string) => {
      rowRef.current?.show(text, prefersReducedMotion() ? 0 : 70);
    };
    const stopWatch = watchPlayback(
      section,
      (active) => {
        if (!active) return;
        show(done ? "READY?" : "KICKOFF");
        if (done) return;
        done = true;
        playing = true;
        timer = window.setTimeout(() => {
          if (playing) show("READY?");
        }, 1800);
      },
      0.4,
    );
    return () => {
      playing = false;
      window.clearTimeout(timer);
      window.clearTimeout(focusTimer.current);
      stopWatch();
    };
  }, []);

  return (
    <section className="home-fin" ref={sectionRef}>
      <div className="home-rows">
        <SplitFlapRow ref={rowRef} count={7} />
      </div>
      <h2>Your league has a story.</h2>
      <p>One username brings up every season you've played on Sleeper.</p>
      <button
        type="button"
        className="home-finale"
        onClick={() => {
          const input = document.getElementById("sleeper-username");
          if (!(input instanceof HTMLInputElement)) return;
          const reduced = prefersReducedMotion();
          input.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "center",
          });
          focusTimer.current = window.setTimeout(
            () => input.focus({ preventScroll: true }),
            reduced ? 0 : 700,
          );
        }}
      >
        Enter your username
        <ArrowUp aria-hidden className="size-3.5" />
      </button>
    </section>
  );
}
