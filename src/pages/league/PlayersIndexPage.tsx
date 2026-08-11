import { EmptyState } from "../../components/ui/EmptyState";

/** Full player directory removed — use manager “Most rostered players”. */
export function PlayersIndexPage() {
  return (
    <EmptyState
      title="Players directory not used"
      description="League player pages were removed to keep the app fast. See each manager’s top rostered players on their profile."
    />
  );
}
