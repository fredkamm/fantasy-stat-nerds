import { Link } from "react-router";
import { cn } from "../../lib/cn";
import { Card } from "./Card";

type AvatarCardProps = {
  name: string;
  subtitle?: string;
  initials: string;
  to?: string;
  meta?: string;
};

export function AvatarCard({ name, subtitle, initials, to, meta }: AvatarCardProps) {
  const body = (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full",
          "bg-(--accent-soft) font-semibold text-(--accent)",
        )}
        aria-hidden
      >
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate font-medium text-(--text-primary)">{name}</p>
        {subtitle ? (
          <p className="truncate text-sm text-(--text-secondary)">{subtitle}</p>
        ) : null}
        {meta ? <p className="mt-1 text-xs text-(--text-secondary)">{meta}</p> : null}
      </div>
    </div>
  );

  if (to) {
    return (
      <Card as="article" className="transition hover:border-(--accent)">
        <Link to={to} className="block text-inherit">
          {body}
        </Link>
      </Card>
    );
  }

  return <Card as="article">{body}</Card>;
}
