import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { SignInPrompt } from "../../components/account/SignInPrompt";
import {
  compareBySleeperOrder,
  PUBLIC_LEAGUE_CLEAR,
  PUBLIC_LEAGUE_PEEK,
} from "../../components/discovery/discoveryList";
import { useAuth } from "../../lib/auth/useAuth";
import { cn } from "../../lib/cn";
import { initials } from "../../lib/format/managerLabel";
import { SplitFlapRow, type SplitFlapHandle } from "./splitFlap";
import { prefersReducedMotion } from "./useHomeMotion";

const RECORD_COUNT = 8;
const SEED_COUNT = 4;
const POINTS_COUNT = 5;

type Run = {
  alive: () => boolean;
  wait: (ms: number) => Promise<boolean>;
  track: (animation: Animation | undefined) => void;
  stop: () => void;
};

type BigBoardProps = {
  host: HTMLElement;
  leagues: DiscoveryLeagueCard[];
  introduce: boolean;
  fromHeight: number;
};

function leagueName(league: DiscoveryLeagueCard): string {
  return league.name ?? "Unnamed league";
}

function recordLabel(league: DiscoveryLeagueCard): string {
  if (league.wins == null || league.losses == null || league.ties == null) return "—";
  if (league.ties > 0) return `${league.wins}-${league.losses}-${league.ties}`;
  return `${league.wins}-${league.losses}`;
}

function recordFlaps(league: DiscoveryLeagueCard): string | null {
  if (league.wins == null || league.losses == null || league.ties == null) return null;
  const wins = String(league.wins).padStart(2);
  const losses = String(league.losses).padStart(2);
  const body = league.ties > 0 ? `${wins}-${losses}-${league.ties}` : `${wins}-${losses}`;
  return body.padEnd(RECORD_COUNT).slice(0, RECORD_COUNT);
}

function ordinal(seed: number): string {
  const teen = seed % 100;
  const digit = seed % 10;
  const suffix =
    teen > 10 && teen < 14
      ? "TH"
      : digit === 1
        ? "ST"
        : digit === 2
          ? "ND"
          : digit === 3
            ? "RD"
            : "TH";
  return `${seed}${suffix}`.padEnd(SEED_COUNT).slice(0, SEED_COUNT);
}

function pointsFlaps(points: number): string {
  return String(points).padStart(POINTS_COUNT).slice(-POINTS_COUNT);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function createRun(): Run {
  const timers = new Set<number>();
  const animations: Animation[] = [];
  let pending: ((ok: boolean) => void) | null = null;
  let stopped = false;
  return {
    alive: () => !stopped,
    wait(ms: number) {
      if (stopped) return Promise.resolve(false);
      return new Promise((resolve) => {
        const id = window.setTimeout(() => {
          timers.delete(id);
          pending = null;
          resolve(!stopped);
        }, ms);
        timers.add(id);
        pending = (ok) => {
          window.clearTimeout(id);
          timers.delete(id);
          resolve(ok);
        };
      });
    },
    track(animation) {
      if (animation) animations.push(animation);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      pending?.(false);
      pending = null;
      for (const animation of animations) animation.cancel();
    },
  };
}

function LeagueMark({
  league,
  className,
}: {
  league: DiscoveryLeagueCard;
  className?: string;
}) {
  const name = leagueName(league);
  if (league.avatarUrl) {
    return <img src={league.avatarUrl} alt="" className={className} />;
  }
  return (
    <span className={cn(className, "is-initials")} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function BigBoard({ host, leagues, introduce, fromHeight }: BigBoardProps) {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const ordered = useMemo(() => [...leagues].sort(compareBySleeperOrder), [leagues]);
  const shown = signedIn
    ? ordered
    : ordered.slice(0, PUBLIC_LEAGUE_CLEAR + PUBLIC_LEAGUE_PEEK);
  const peekFrom =
    !signedIn && ordered.length > PUBLIC_LEAGUE_CLEAR
      ? PUBLIC_LEAGUE_CLEAR
      : shown.length;
  const showSignIn = status === "signedOut" && ordered.length > PUBLIC_LEAGUE_CLEAR;
  const [selected, setSelected] = useState(0);
  const [previousName, setPreviousName] = useState("");
  const league = shown[Math.min(selected, Math.max(shown.length - 1, 0))] ?? shown[0];

  const selectedRef = useRef(selected);
  const shownRef = useRef(shown);
  const stopRef = useRef<(() => void) | null>(null);
  const picking = useRef(false);
  const seen = useRef(false);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const recordRef = useRef<SplitFlapHandle>(null);
  const seedRef = useRef<SplitFlapHandle>(null);
  const pointsRef = useRef<SplitFlapHandle>(null);
  const deskRef = useRef<HTMLAnchorElement>(null);
  const mobileRef = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    selectedRef.current = selected;
    shownRef.current = shown;
  });

  const clearCount = peekFrom;

  function rollStats(card: DiscoveryLeagueCard, delay: number, gap: number) {
    const record = recordFlaps(card);
    const seed = card.seed == null ? null : ordinal(card.seed);
    const points = card.pointsFor == null ? null : pointsFlaps(card.pointsFor);
    if (record) recordRef.current?.roll(record, delay, 60);
    if (seed) seedRef.current?.roll(seed, delay + gap, 55);
    if (points) pointsRef.current?.roll(points, delay + gap * 2, 55);
  }

  function placeMark(instant: boolean) {
    const rail = railRef.current;
    const mark = markRef.current;
    const button = rail?.querySelectorAll<HTMLElement>(".home-ch")[selectedRef.current];
    if (!rail || !mark || !button) return;
    const logo = button.querySelector<HTMLElement>(".home-rail-logo");
    const pad = 3;
    const x = button.offsetLeft + (logo?.offsetLeft ?? 0) - pad;
    const y = button.offsetTop + (logo?.offsetTop ?? 0) - pad;
    mark.style.width = `${(logo?.offsetWidth ?? button.offsetWidth) + pad * 2}px`;
    mark.style.height = `${(logo?.offsetHeight ?? button.offsetHeight) + pad * 2}px`;
    const next = `translate(${x}px, ${y}px)`;
    if (instant || prefersReducedMotion()) {
      for (const animation of mark.getAnimations()) animation.cancel();
      mark.style.transform = next;
    } else {
      mark.animate([{ transform: mark.style.transform || next }, { transform: next }], {
        duration: 320,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "forwards",
      });
      mark.style.transform = next;
    }
  }

  function flipName(run: Run, delay: number) {
    const root = nameRef.current;
    const card = shownRef.current[selectedRef.current];
    if (card) setPreviousName(leagueName(card).toUpperCase());
    if (!root || prefersReducedMotion()) return;
    const letters = [...root.querySelectorAll<HTMLElement>("[data-letter]")];
    for (const [index, letter] of letters.entries()) {
      if (letter.dataset.same === "1") continue;
      run.track(
        letter.animate(
          [
            { transform: "rotateX(90deg)", opacity: 0 },
            { transform: "rotateX(0deg)", opacity: 1 },
          ],
          {
            duration: 260,
            delay: delay + index * 16,
            easing: "ease-out",
            fill: "backwards",
          },
        ),
      );
    }
  }

  function scrollRail() {
    const rail = railRef.current;
    const button = rail?.querySelectorAll<HTMLElement>(".home-ch")[selectedRef.current];
    if (!rail || !button) return;
    const left = button.offsetLeft - (rail.clientWidth - button.offsetWidth) / 2;
    rail.scrollTo({
      left: Math.max(0, left),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function choose(index: number) {
    if (index < 0 || index >= clearCount || index === selectedRef.current) return;
    picking.current = true;
    stopRef.current?.();
    setSelected(index);
  }

  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(() => placeMark(true));
    observer.observe(rail);
    return () => observer.disconnect();
  }, [shown.length]);

  useLayoutEffect(() => {
    const run = createRun();
    const stop = () => {
      run.stop();
      host.style.height = "";
      if (railRef.current) {
        railRef.current.style.height = "";
        railRef.current.style.overflow = "";
      }
      for (const link of [deskRef.current, mobileRef.current]) {
        if (link) link.style.opacity = "";
      }
    };
    stopRef.current = stop;
    const card = shownRef.current[0];
    if (!card) return stop;

    if (!introduce) {
      rollStats(card, 0, 0);
      placeMark(true);
      const fade = { duration: 350, easing: "ease", fill: "both" as const };
      run.track(host.animate([{ opacity: 0 }, { opacity: 1 }], fade));
      if (railRef.current) {
        run.track(railRef.current.animate([{ opacity: 0 }, { opacity: 1 }], fade));
      }
      setPreviousName(leagueName(card).toUpperCase());
      return stop;
    }

    const rail = railRef.current;
    if (rail) {
      rail.style.height = "0px";
      rail.style.overflow = "hidden";
    }
    for (const link of [deskRef.current, mobileRef.current]) {
      if (link) link.style.opacity = "0";
    }

    if (fromHeight > 0) {
      const end = Math.max(fromHeight, host.scrollHeight);
      const grow = host.animate([{ height: `${fromHeight}px` }, { height: `${end}px` }], {
        duration: 460,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "forwards",
      });
      run.track(grow);
      grow.addEventListener("finish", () => {
        if (run.alive()) host.style.height = "";
      });
    }

    const logo = logoRef.current;
    if (logo) {
      run.track(
        logo.animate(
          [
            { transform: "translateY(-46px) scale(0.6) rotateX(50deg)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
        ),
      );
    }
    if (metaRef.current) {
      run.track(
        metaRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 280,
          delay: 420,
          fill: "backwards",
        }),
      );
    }

    flipName(run, 80);
    rollStats(card, 240, 180);

    void (async () => {
      if (!(await run.wait(960))) return;
      const rail = railRef.current;
      if (rail && run.alive()) {
        rail.style.overflow = "hidden";
        rail.style.height = "auto";
        const full = rail.scrollHeight;
        rail.style.height = "0px";
        const open = rail.animate([{ height: "0px" }, { height: `${full}px` }], {
          duration: 380,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "forwards",
        });
        run.track(open);
        open.addEventListener("finish", () => {
          if (!run.alive()) return;
          rail.style.height = "";
          rail.style.overflow = "";
        });
        for (const [index, tile] of [
          ...rail.querySelectorAll<HTMLElement>(".home-ch"),
        ].entries()) {
          const peek = tile.classList.contains("is-peek");
          run.track(
            tile.animate(
              [
                { transform: "translateX(160px) rotate(14deg)", opacity: 0 },
                { transform: "none", opacity: peek ? 0.45 : 1 },
              ],
              {
                duration: 360,
                delay: index * 55,
                easing: "cubic-bezier(.2,.8,.2,1)",
                fill: "backwards",
              },
            ),
          );
        }
        if (markRef.current) {
          run.track(
            markRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 280,
              delay: 300,
              fill: "backwards",
            }),
          );
        }
        placeMark(true);
      }
      if (!(await run.wait(560))) return;
      const rise = {
        duration: 340,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "backwards" as const,
      };
      for (const link of [deskRef.current, mobileRef.current]) {
        if (!link) continue;
        link.style.opacity = "";
        run.track(
          link.animate(
            [
              { transform: "translateY(16px)", opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            rise,
          ),
        );
      }
    })();

    return stop;
  }, [fromHeight, host, introduce]);

  useLayoutEffect(() => {
    if (!seen.current) {
      seen.current = true;
      return;
    }
    if (!picking.current) return;
    picking.current = false;
    const run = createRun();
    stopRef.current = run.stop;
    const card = shownRef.current[selectedRef.current];
    if (!card) return run.stop;
    const logo = logoRef.current;
    if (logo && !prefersReducedMotion()) {
      const out = logo.animate(
        [
          { transform: "rotateY(0deg)", opacity: 1 },
          { transform: "rotateY(90deg)", opacity: 0 },
        ],
        { duration: 140, easing: "ease-in", fill: "forwards" },
      );
      run.track(out);
      void out.finished
        .then(() => {
          if (!run.alive()) return;
          run.track(
            logo.animate(
              [
                { transform: "rotateY(-90deg)", opacity: 0 },
                { transform: "rotateY(0deg)", opacity: 1 },
              ],
              { duration: 170, easing: "ease-out", fill: "forwards" },
            ),
          );
        })
        .catch(() => undefined);
    }
    flipName(run, 60);
    rollStats(card, 80, 90);
    placeMark(false);
    scrollRail();
    return run.stop;
  }, [selected]);

  if (!league) return null;

  const name = leagueName(league);
  const upperName = name.toUpperCase();
  const record = recordFlaps(league);
  const seedText = league.seed == null ? null : ordinal(league.seed);
  const pointsText = league.pointsFor == null ? null : pointsFlaps(league.pointsFor);
  const total = shown.length;

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function onPointerUp(event: ReactPointerEvent<HTMLElement>) {
    const start = swipe.current;
    swipe.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    choose(selectedRef.current + (dx < 0 ? 1 : -1));
  }

  const feature = (
    <div className="home-feat" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      <div className="home-feat-top">
        <p className="home-kicker">
          LEAGUE <b>{pad2(selected + 1)}</b> / {pad2(total)}
        </p>
        <Link
          ref={deskRef}
          className="home-open is-dk"
          to={`/leagues/${league.leagueSeasonId}`}
        >
          OPEN LEAGUE
        </Link>
      </div>
      <div className="home-feat-id">
        <div ref={logoRef} className="home-logo">
          <LeagueMark league={league} className="home-logo-img" />
        </div>
        <h2 ref={nameRef} className="home-name">
          {[...upperName].map((character, index) => (
            <span
              key={`${index}-${character}`}
              data-letter=""
              data-same={character === previousName[index] ? "1" : undefined}
            >
              {character === " " ? "\u00a0" : character}
            </span>
          ))}
        </h2>
      </div>
      <p className="sr-only" aria-live="polite">
        {name}. Record {recordLabel(league)}. Seed{" "}
        {league.seed == null ? "—" : ordinal(league.seed).trim()}. Points{" "}
        {league.pointsFor ?? "—"}.
      </p>
      <div ref={metaRef} className="home-meta">
        <Stat label="RECORD" text={record} count={RECORD_COUNT} rowRef={recordRef} />
        <Stat label="SEED" text={seedText} count={SEED_COUNT} rowRef={seedRef} />
        <Stat
          label="POINTS FOR"
          text={pointsText}
          count={POINTS_COUNT}
          rowRef={pointsRef}
        />
      </div>
      <Link
        ref={mobileRef}
        className="home-open is-mb"
        to={`/leagues/${league.leagueSeasonId}`}
      >
        OPEN LEAGUE
      </Link>
    </div>
  );

  return (
    <>
      {createPortal(feature, host)}
      <div className="home-railw">
        <div
          ref={railRef}
          className="home-rail"
          role="group"
          aria-label="Leagues"
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            choose(selectedRef.current + (event.key === "ArrowRight" ? 1 : -1));
          }}
        >
          <div ref={markRef} className="home-mark" aria-hidden="true" />
          {shown.map((item, index) => {
            const peek = index >= peekFrom;
            const label = leagueName(item);
            if (peek) {
              return (
                <div
                  key={item.leagueSeasonId}
                  className="home-ch is-peek"
                  inert
                  aria-hidden="true"
                >
                  <em>{pad2(index + 1)}</em>
                  <LeagueMark league={item} className="home-rail-logo" />
                </div>
              );
            }
            return (
              <button
                key={item.leagueSeasonId}
                type="button"
                className={cn("home-ch", index === selected && "is-on")}
                aria-label={label}
                aria-current={index === selected ? "true" : undefined}
                onClick={() => choose(index)}
              >
                <em>{pad2(index + 1)}</em>
                <LeagueMark league={item} className="home-rail-logo" />
              </button>
            );
          })}
        </div>
      </div>
      {showSignIn ? <SignInPrompt embedded /> : null}
    </>
  );
}

function Stat({
  label,
  text,
  count,
  rowRef,
}: {
  label: string;
  text: string | null;
  count: number;
  rowRef: RefObject<SplitFlapHandle | null>;
}) {
  return (
    <div className="home-stat">
      <span className="home-stat-k">{label}</span>
      {text == null ? (
        <span className="home-stat-dash" aria-hidden="true">
          —
        </span>
      ) : (
        <SplitFlapRow ref={rowRef} count={count} compact />
      )}
    </div>
  );
}
