import { useNavigate } from "react-router";
import { Clock } from "lucide-react";
import { MAGIC_LINK_TTL_MINUTES } from "../../../shared/api/account";
import { AuthScreen } from "../../components/account/AuthScreen";
import { EmailLinkForm } from "../../components/account/EmailLinkForm";
import { IconWell } from "../../components/ui/IconWell";
import { readSignInEmail } from "../../lib/auth/signInEmail";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function LinkExpiredPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const navigate = useNavigate();

  return (
    <AuthScreen
      icon={<IconWell icon={Clock} tone="warning" size="lg" />}
      title="This link no longer works"
      description={`Sign-in links work once and expire after ${MAGIC_LINK_TTL_MINUTES} minutes. Enter your email and we'll send a fresh one.`}
    >
      <EmailLinkForm
        ctaLabel="Email me a new link"
        initialEmail={readSignInEmail()}
        onSent={(email) => navigate("/sign-in/check-email", { state: { email } })}
      />
    </AuthScreen>
  );
}
