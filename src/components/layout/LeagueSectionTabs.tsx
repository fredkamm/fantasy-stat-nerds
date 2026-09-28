import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { cn } from "../../lib/cn";
import { centerTabScrollLeft } from "./centerTabScrollLeft";
import {
  getLeagueNavLinks,
  isLeagueNavPathActive,
  isLeagueNavPathRelated,
  leagueNavHref,
} from "./leagueNavLinks";

type EdgeFade = { start: boolean; end: boolean };

export function LeagueSectionTabs({ leagueId }: { leagueId: string }) {
  const { pathname } = useLocation();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const landingPath = useRef(pathname);
  const [edges, setEdges] = useState<EdgeFade>({ start: false, end: false });
  const base = `/leagues/${leagueId}`;

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const updateEdges = () => {
      const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      setEdges({
        start: scroller.scrollLeft > 2,
        end: max - scroller.scrollLeft > 2,
      });
    };

    scroller.addEventListener("scroll", updateEdges, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateEdges);
    observer?.observe(scroller);

    const active = scroller.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) {
      const left = centerTabScrollLeft(scroller, active);
      const reduceMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior =
        pathname === landingPath.current || reduceMotion ? "auto" : "smooth";
      if (typeof scroller.scrollTo === "function") {
        scroller.scrollTo({ left, behavior });
      } else {
        scroller.scrollLeft = left;
      }
    }
    updateEdges();

    return () => {
      scroller.removeEventListener("scroll", updateEdges);
      observer?.disconnect();
    };
  }, [pathname, leagueId]);

  return (
    <nav aria-label="League sections" className="relative border-b border-(--border)">
      <div
        ref={scrollerRef}
        className="flex touch-manipulation scrollbar-none gap-[22px] overflow-x-auto overflow-y-hidden overscroll-x-contain px-4"
      >
        {getLeagueNavLinks().map((link) => {
          const href = leagueNavHref(base, link);
          const active =
            isLeagueNavPathActive(pathname, href, link.end) ||
            isLeagueNavPathRelated(pathname, base, link);
          return (
            <Link
              key={link.to}
              to={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "min-h-touch inline-flex shrink-0 items-center border-b-2 px-0 text-sm font-semibold whitespace-nowrap",
                "focus-visible:outline-2 focus-visible:outline-offset-[-2px]! focus-visible:outline-(--focus-ring)",
                active
                  ? "border-(--accent) text-(--text-primary)"
                  : "border-transparent text-(--text-secondary)",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
      {edges.start ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-(--background) to-transparent"
        />
      ) : null}
      {edges.end ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-(--background) to-transparent"
        />
      ) : null}
    </nav>
  );
}
