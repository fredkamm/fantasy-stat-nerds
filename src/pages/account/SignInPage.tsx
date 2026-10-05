import { Navigate, useNavigate, Link } from "react-router";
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
      description="We'll email you a 6-digit code. No password needed."
    >
      <EmailLinkForm
        ctaLabel="Email me a code"
        initialEmail={readSignInEmail()}
        onSent={(email) => navigate("/sign-in/check-email", { state: { email } })}
      />
      <p className="mt-4 text-center text-xs text-(--text-secondary)">
        By continuing you agree to the{" "}
        <Link to="/terms" className="text-(--accent) underline">
          Terms
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="text-(--accent) underline">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthScreen>
  );
}
