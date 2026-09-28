export function RateLimitNotice() {
  return (
    <p
      role="status"
      className="rounded-md border border-(--warning)/35 bg-(--warning-soft) px-3.5 py-3 text-[13px] text-(--warning)"
    >
      Too many link requests. Try again in a few minutes.
    </p>
  );
}
