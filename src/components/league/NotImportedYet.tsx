import { EmptyState } from "../ui/EmptyState";

type NotImportedYetProps = {
  title?: string;
};

/** Honest placeholder until Phase 06+ historical import and calculators land. */
export function NotImportedYet({
  title = "Not available yet",
}: NotImportedYetProps) {
  return (
    <EmptyState
      title={title}
      description="This league’s historical seasons have not been imported. Fantasy Stat Nerds will not invent analytics from missing history."
    />
  );
}
