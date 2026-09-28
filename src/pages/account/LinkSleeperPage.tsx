import { AuthScreen } from "../../components/account/AuthScreen";
import { SleeperUsernameForm } from "../../components/account/SleeperUsernameForm";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function LinkSleeperPage() {
  useDocumentTitle(formatPageTitle("Link Sleeper"));
  const { me } = useAuth();
  const firstLink = !me?.sleeper;

  return (
    <AuthScreen
      step={firstLink ? "Step 2 of 2" : undefined}
      title="Link your Sleeper account"
      description="We use it to find your leagues. We only read public Sleeper data."
    >
      <SleeperUsernameForm afterSave={firstLink ? "my-leagues" : "account"} />
    </AuthScreen>
  );
}
