import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";
import {
  segmentedTabBarClassName,
  segmentedTabListClassName,
  segmentedTabStackClassName,
  segmentedTabTriggerClassName,
} from "../ui/segmentedTabs";
import {
  getLeagueNavLinks,
  isLeagueNavPathActive,
  isLeagueNavPathRelated,
  leagueNavHref,
  type LeagueNavLink,
} from "./leagueNavLinks";

type LeagueNavProps = {
  leagueId: string;
};

export function LeagueNav({ leagueId }: LeagueNavProps) {
  const base = `/leagues/${leagueId}`;
  const links = getLeagueNavLinks();
  const location = useLocation();
  const { containerRef, measureRef, compact } = useFitsInContainer();
  const current =
    links.find((link) =>
      isLeagueNavPathActive(location.pathname, leagueNavHref(base, link), link.end),
    ) ??
    links.find((link) => isLeagueNavPathRelated(location.pathname, base, link));

  return (
    <nav
      ref={containerRef}
      aria-label="League sections"
      className="relative mb-6 w-full min-w-0"
    >
      <ul
        ref={measureRef}
        aria-hidden
        className={cn(segmentedTabListClassName, "pointer-events-none invisible absolute")}
      >
        {links.map((link) => (
          <li key={link.to} className="shrink-0">
            <span className={segmentedTabTriggerClassName(false)}>{link.label}</span>
          </li>
        ))}
      </ul>

      {compact ? (
        <LeagueNavDropdown
          key={location.pathname}
          base={base}
          links={links}
          pathname={location.pathname}
          currentLabel={current?.label ?? "Go to"}
          currentRelated={
            current != null && isLeagueNavPathRelated(location.pathname, base, current)
          }
        />
      ) : (
        <ul className={segmentedTabListClassName}>
          {links.map((link) => {
            const href = leagueNavHref(base, link);
            const selected = isLeagueNavPathActive(location.pathname, href, link.end);
            const related = isLeagueNavPathRelated(location.pathname, base, link);
            return (
              <li key={link.to} className="shrink-0">
                <NavLink
                  to={href}
                  end={link.end}
                  className={segmentedTabTriggerClassName(selected, related)}
                >
                  {link.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}

function LeagueNavDropdown({
  base,
  links,
  pathname,
  currentLabel,
  currentRelated,
}: {
  base: string;
  links: LeagueNavLink[];
  pathname: string;
  currentLabel: string;
  currentRelated: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <div className={segmentedTabBarClassName}>
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            segmentedTabTriggerClassName(!currentRelated, currentRelated),
            "w-full justify-between gap-3 px-4",
          )}
        >
          {currentLabel}
          <ChevronDown
            aria-hidden
            className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
          />
        </button>
      </div>

      {open ? (
        <ul
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          className={cn(segmentedTabStackClassName, "shadow-soft absolute z-20 mt-2")}
        >
          {links.map((link) => {
            const href = leagueNavHref(base, link);
            const selected = isLeagueNavPathActive(pathname, href, link.end);
            const related = isLeagueNavPathRelated(pathname, base, link);
            return (
              <li key={link.to} role="none">
                <NavLink
                  to={href}
                  end={link.end}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={cn(
                    segmentedTabTriggerClassName(selected, related),
                    "w-full justify-start px-4",
                  )}
                >
                  {link.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function useFitsInContainer() {
  const containerRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLUListElement>(null);
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const update = () => {
      const available = container.clientWidth;
      if (available === 0) return;
      setCompact(measure.scrollWidth > available);
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(measure);
    return () => observer.disconnect();
  }, []);

  return { containerRef, measureRef, compact };
}
