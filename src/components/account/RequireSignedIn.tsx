import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../lib/auth/useAuth";
import { LoadingState } from "../ui/LoadingState";

export function RequireSignedIn() {
  const { status } = useAuth();
  if (status === "loading") return <LoadingState label="Loading your account" />;
  if (status === "signedOut") return <Navigate to="/sign-in" replace />;
  return <Outlet />;
}
