import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { cn } from "../../lib/cn";
import { centerTabScrollLeft } from "./centerTabScrollLeft";
import {
  getLeagueNavLinks,
  isLeagueNavPathActive,
  isLeagueNavPathRelated,
  leagueNavHref,
} from "./leagueNavLinks";

export function LeagueSectionTabs({ leagueId }: { leagueId: string }) {
  const { pathname } = useLocation();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const landingPath = useRef(pathname);
  const base = `/leagues/${leagueId}`;

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const active = scroller.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) return;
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
  }, [pathname, leagueId]);

  return (
    <nav aria-label="League sections">
      <div
        ref={scrollerRef}
        className="league-tabs flex h-12 touch-manipulation scrollbar-none gap-[22px] overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-[#243141] px-5 min-[900px]:gap-7 min-[900px]:px-10"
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
                "-mb-px inline-flex shrink-0 items-center border-b-2 text-[15px] font-semibold whitespace-nowrap",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--focus-ring)",
                active
                  ? "border-[#45c7b8] text-(--text-primary)"
                  : "border-transparent text-(--text-secondary)",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
