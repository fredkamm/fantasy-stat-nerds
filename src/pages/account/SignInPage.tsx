import { Navigate, useNavigate } from "react-router";
import { AuthScreen } from "../../components/account/AuthScreen";
import { EmailLinkForm } from "../../components/account/EmailLinkForm";
import { useAuth } from "../../lib/auth/useAuth";
import { readSignInEmail } from "../../lib/auth/signInEmail";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { LoadingState } from "../../components/ui/LoadingState";

export function SignInPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  const navigate = useNavigate();
  const { status } = useAuth();

  if (status === "loading") return <LoadingState label="Loading your account" />;
  if (status === "signedIn") return <Navigate to="/my-leagues" replace />;

  return (
    <AuthScreen
      step="Step 1 of 2"
      title="What's your email?"
      description="We'll send you a sign-in link. No password needed."
    >
      <EmailLinkForm
        ctaLabel="Email me a link"
        initialEmail={readSignInEmail()}
        finePrint="Browsing league history stays free without an account."
        onSent={(email) => navigate("/sign-in/check-email", { state: { email } })}
      />
    </AuthScreen>
  );
}
