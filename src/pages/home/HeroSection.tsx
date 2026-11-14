import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { ArrowRight, ArrowUp } from "lucide-react";
import { Link } from "react-router";
import type { DiscoveryLeagueCard } from "../../../shared/api/discovery";
import { formatLeagueStatus } from "../../../shared/sleeper/display";
import { SignInPrompt } from "../../components/account/SignInPrompt";
import { EmptyState } from "../../components/ui/EmptyState";
import { useAuth } from "../../lib/auth/useAuth";
import { cn } from "../../lib/cn";
import { initials } from "../../lib/format/managerLabel";
import { FieldCanvas } from "./FieldCanvas";
import { LedTicker } from "./LedTicker";
import { SplitFlapRow, type SplitFlapHandle } from "./splitFlap";
import { prefersReducedMotion, watchPlayback } from "./useHomeMotion";

const CYCLE_WORDS = ["LEAGUE.", "SEASON.", "TRADE.", "RIVALRY.", "DRAFT.", "SUNDAY."];
const PUBLIC_LEAGUE_CLEAR = 3;
const PUBLIC_LEAGUE_PEEK = 2;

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
  managerId: string | null;
  dealKey: number;
};

function foundLabel(count: number): string {
  if (count > 99) return "FOUND";
  return `FOUND ${count}`;
}

function bySleeperOrder(a: DiscoveryLeagueCard, b: DiscoveryLeagueCard): number {
  const orderA = a.displayOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.displayOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;
  return (a.name ?? "").localeCompare(b.name ?? "");
}

function leagueSubtitle(league: DiscoveryLeagueCard): string {
  const parts: string[] = [];
  if (league.totalRosters != null) parts.push(`${league.totalRosters} TEAM`);
  if (league.leagueType) parts.push(league.leagueType.toUpperCase());
  else if (league.season) parts.push(league.season);
  return parts.join(" · ");
}

function leagueStats(
  league: DiscoveryLeagueCard,
): Array<{ label: string; value: string }> {
  const stats: Array<{ label: string; value: string }> = [];
  if (league.championships != null) {
    stats.push({ label: "TITLES", value: String(league.championships) });
  }
  if (league.seasonsParticipated != null) {
    stats.push({ label: "SEASONS", value: String(league.seasonsParticipated) });
  }
  if (stats.length > 0) return stats.slice(0, 2);
  const status = formatLeagueStatus(league.status);
  if (status) stats.push({ label: "STATUS", value: status });
  if (league.season) stats.push({ label: "SEASON", value: league.season });
  return stats.slice(0, 2);
}

function LeagueCardBody({ league }: { league: DiscoveryLeagueCard }) {
  const title = league.name ?? "Unnamed league";
  const subtitle = leagueSubtitle(league);
  const stats = leagueStats(league);
  return (
    <>
      {league.avatarUrl ? (
        <img src={league.avatarUrl} alt="" className="home-av" />
      ) : (
        <div className="home-av" aria-hidden="true">
          {initials(title)}
        </div>
      )}
      <p className="home-lc-name">{title}</p>
      {subtitle ? <p className="home-lc-meta">{subtitle}</p> : null}
      {stats.length > 0 ? (
        <div className="home-st">
          {stats.map((stat) => (
            <span key={stat.label}>
              {stat.label}
              <b>{stat.value}</b>
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
}

function LeagueDeck({
  leagues,
  boardRef,
  dealKey,
}: {
  leagues: DiscoveryLeagueCard[];
  boardRef: RefObject<HTMLElement | null>;
  dealKey: number;
}) {
  const deckRef = useRef<HTMLDivElement>(null);
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const ordered = useMemo(() => [...leagues].sort(bySleeperOrder), [leagues]);
  const shown = signedIn
    ? ordered
    : ordered.slice(0, PUBLIC_LEAGUE_CLEAR + PUBLIC_LEAGUE_PEEK);
  const peekFrom =
    !signedIn && ordered.length > PUBLIC_LEAGUE_CLEAR
      ? PUBLIC_LEAGUE_CLEAR
      : shown.length;
  const showSignIn = status === "signedOut" && ordered.length > PUBLIC_LEAGUE_CLEAR;
  const fan = shown.length < 5;
  const visibleKey = shown.map((league) => league.leagueSeasonId).join(",");

  useEffect(() => {
    const deck = deckRef.current;
    const board = boardRef.current;
    if (!deck || !board) return;
    const cards = [...deck.querySelectorAll<HTMLElement>(".home-lc")];
    if (cards.length === 0) return;

    const mobile = window.innerWidth < 900;
    const spread = mobile ? 44 : 150;
    const tilt = mobile ? 7 : 5;
    const drop = mobile ? 10 : 14;
    const finFor = (index: number) => {
      if (!fan) return "none";
      const k = index - (cards.length - 1) / 2;
      return `translate(${k * spread}px, ${Math.abs(k) * drop}px) rotate(${k * tilt}deg)`;
    };

    for (const [index, card] of cards.entries()) {
      card.style.zIndex = String(10 + index);
      if (fan) card.style.transform = finFor(index);
    }
    if (prefersReducedMotion()) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];
    const frame = requestAnimationFrame(() => {
      if (cancelled) return;
      const boardBox = board.getBoundingClientRect();
      const deckBox = deck.getBoundingClientRect();
      const hover = window.matchMedia("(pointer: fine)").matches;
      for (const [index, card] of cards.entries()) {
        const fin = finFor(index);
        const k = index - (cards.length - 1) / 2;
        let fromX =
          boardBox.left + boardBox.width / 2 - (deckBox.left + deckBox.width / 2);
        let fromY = boardBox.top + boardBox.height / 2 - (deckBox.top + 40);
        if (!fan) {
          const cardBox = card.getBoundingClientRect();
          fromX = boardBox.left + boardBox.width / 2 - (cardBox.left + cardBox.width / 2);
          fromY = boardBox.top + boardBox.height / 2 - (cardBox.top + cardBox.height / 2);
        }
        const mid = fan
          ? `translate(${k * spread * 0.4}px, -30px) rotate(${k * tilt * 2.5}deg) scale(1.05)`
          : "translate(0px, -12px) scale(1.02)";
        card.animate(
          [
            {
              transform: `translate(${fromX}px, ${fromY}px) rotate(${(Math.random() - 0.5) * 40}deg) scale(0.25)`,
              opacity: 0,
            },
            { opacity: 1, offset: 0.25 },
            { transform: mid, offset: 0.7 },
            { transform: fin, opacity: 1 },
          ],
          {
            duration: 900,
            delay: index * 130,
            easing: "cubic-bezier(.2,.8,.2,1)",
            fill: "backwards",
          },
        );
        if (!fan || !hover) continue;
        const onEnter = () => {
          card.animate([{ transform: fin }, { transform: `${fin} translateY(-18px)` }], {
            duration: 250,
            fill: "forwards",
            easing: "ease-out",
          });
        };
        const onLeave = () => {
          card.animate([{ transform: `${fin} translateY(-18px)` }, { transform: fin }], {
            duration: 250,
            fill: "forwards",
            easing: "ease-out",
          });
        };
        card.addEventListener("mouseenter", onEnter);
        card.addEventListener("mouseleave", onLeave);
        cleanups.push(() => {
          card.removeEventListener("mouseenter", onEnter);
          card.removeEventListener("mouseleave", onLeave);
        });
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      for (const cleanup of cleanups) cleanup();
      for (const card of cards) {
        for (const animation of card.getAnimations()) animation.cancel();
      }
    };
  }, [boardRef, dealKey, fan, visibleKey]);

  return (
    <>
      <div ref={deckRef} className={cn("home-deck", fan ? "is-fan" : "is-grid")}>
        {shown.map((league, index) => {
          const peek = index >= peekFrom;
          if (peek) {
            return (
              <div
                key={league.leagueSeasonId}
                className="home-lc is-peek"
                inert
                aria-hidden="true"
              >
                <LeagueCardBody league={league} />
              </div>
            );
          }
          return (
            <Link
              key={league.leagueSeasonId}
              to={`/leagues/${league.leagueSeasonId}`}
              className="home-lc"
            >
              <LeagueCardBody league={league} />
            </Link>
          );
        })}
      </div>
      {showSignIn ? <SignInPrompt embedded /> : null}
    </>
  );
}

function useClock(): string {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return;
      setTime(
        new Date()
          .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
          .toUpperCase(),
      );
    };
    tick();
    const id = window.setInterval(tick, 15000);
    const onVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return time;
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
  managerId,
  dealKey,
}: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<SplitFlapHandle>(null);
  const bottomRef = useRef<SplitFlapHandle>(null);
  const clock = useClock();
  const describedBy = [
    fieldError ? "username-error" : "",
    formError ? "username-form-error" : "",
  ]
    .filter(Boolean)
    .join(" ");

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
      topRef.current?.show("PULLING", 30);
      bottomRef.current?.show("LEAGUES.", 30);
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
  }, [foundCount, phase]);

  const dealt = phase === "found";

  return (
    <section ref={heroRef} className={cn("home-hero", dealt && "is-dealt")}>
      <FieldCanvas heroRef={heroRef} boardRef={boardRef} />
      <div className="home-board" ref={boardRef}>
        <div className="home-bolts" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="home-board-top">
          <span className="home-live">FSN BOARD</span>
          <span>{clock}</span>
        </div>
        <div className="home-rows">
          <SplitFlapRow ref={topRef} count={8} />
          <SplitFlapRow ref={bottomRef} count={8} hot />
        </div>
        <h1 className="sr-only">Every league. Every season. Every trade.</h1>
      </div>

      <p className="home-lede">
        <strong>Your Sleeper leagues, decoded.</strong> Head to head records, playoff
        runs, drafts and pick lineage. History needs no account.
      </p>

      <form className="home-entry" onSubmit={onSubmit} noValidate aria-busy={pending}>
        <label htmlFor="sleeper-username">
          <span>ENTER SLEEPER USERNAME</span>
          <em>NO PASSWORD</em>
        </label>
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
            {pending ? "Searching…" : "PULL LEAGUES"}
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

      {dealt && leagues && leagues.length > 0 ? (
        <LeagueDeck leagues={leagues} boardRef={boardRef} dealKey={dealKey} />
      ) : null}
      {dealt && leagues && leagues.length === 0 ? (
        <div className="home-follow">
          <EmptyState
            title="No NFL leagues found"
            description="This user has no leagues for the current Sleeper NFL season (and no prior-season fallback)."
          />
        </div>
      ) : null}
      {dealt && managerId ? (
        <div className="home-follow">
          {notes.length > 0 ? (
            <ul className="home-notes">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
          <Link to={`/users/${encodeURIComponent(managerId)}`}>Full profile</Link>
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
      <p>One username pulls every season you've played on Sleeper.</p>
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
