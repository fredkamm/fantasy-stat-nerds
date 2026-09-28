import { RATE_LIMIT_MESSAGE } from "../../../shared/api/account";

export function RateLimitNotice() {
  return (
    <p
      role="status"
      className="rounded-md border border-(--warning)/35 bg-(--warning-soft) px-3.5 py-3 text-[13px] text-(--warning)"
    >
      {RATE_LIMIT_MESSAGE}
    </p>
  );
}
