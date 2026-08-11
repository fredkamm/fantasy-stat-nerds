import { EmptyState } from "../../components/ui/EmptyState";

/** Full player ownership pages removed for performance. */
export function PlayerProfilePage() {
  return (
    <EmptyState
      title="Player pages not used"
      description="Per-player ownership history was removed to keep the app fast. See most-rostered players on manager profiles."
    />
  );
}
