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
  const current = links.find((link) =>
    isLeagueNavPathActive(location.pathname, leagueNavHref(base, link), link.end),
  );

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
          base={base}
          links={links}
          currentLabel={current?.label ?? "Go to"}
        />
      ) : (
        <ul className={segmentedTabListClassName}>
          {links.map((link) => (
            <li key={link.to} className="shrink-0">
              <NavLink
                to={leagueNavHref(base, link)}
                end={link.end}
                className={({ isActive }) => segmentedTabTriggerClassName(isActive)}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

function LeagueNavDropdown({
  base,
  links,
  currentLabel,
}: {
  base: string;
  links: LeagueNavLink[];
  currentLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerId = useId();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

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
          className={cn(segmentedTabTriggerClassName(true), "w-full justify-between gap-3 px-4")}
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
          {links.map((link) => (
            <li key={link.to} role="none">
              <NavLink
                to={leagueNavHref(base, link)}
                end={link.end}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(segmentedTabTriggerClassName(isActive), "w-full justify-start px-4")
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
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
