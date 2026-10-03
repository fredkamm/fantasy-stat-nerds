import { StrictMode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import type { MeResponse } from "../../../shared/api/account";
import { AuthProvider } from "../../lib/auth/AuthProvider";
import { MyLeaguesProvider } from "../../lib/auth/MyLeaguesProvider";
import { clearSignInEmail } from "../../lib/auth/signInEmail";
import { AccountPage } from "./AccountPage";
import { CheckEmailPage } from "./CheckEmailPage";
import { LinkSleeperPage } from "./LinkSleeperPage";
import { RequireSignedIn } from "../../components/account/RequireSignedIn";
import { SignInPage } from "./SignInPage";
import { VerifySignInPage } from "./VerifySignInPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearSignInEmail();
  sessionStorage.removeItem("fsn.verifyToken");
  window.history.replaceState(null, "", "/");
});

function me(linked: boolean): MeResponse {
  return {
    user: { id: "user-1", email: "ada@example.com", plan: "free" },
    sleeper: linked
      ? { userId: "99", username: "ada", avatarUrl: "https://example.test/a.png" }
      : null,
    billing: null,
    session: { expiresAt: 1 },
  };
}

function installFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    return Promise.resolve(handler(url, init));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderAt(path: string, signedIn: MeResponse | null, strict = false) {
  let session = signedIn;
  installFetch((url, init) => {
    if (url.endsWith("/api/auth/verify")) {
      session = session ?? me(false);
      return Response.json({ next: session.sleeper ? "/my-leagues" : "/link-sleeper" });
    }
    if (url.endsWith("/api/auth/logout")) {
      session = null;
      return new Response(null, { status: 204 });
    }
    if (url.endsWith("/api/me") && (!init?.method || init.method === "GET")) {
      return session ? Response.json(session) : new Response("{}", { status: 401 });
    }
    return new Response("{}", { status: 404 });
  });

  const tree = (
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <MyLeaguesProvider>
          <Routes>
            <Route path="/" element={<p>Home</p>} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-in/check-email" element={<CheckEmailPage />} />
            <Route path="/sign-in/verify" element={<VerifySignInPage />} />
            <Route element={<RequireSignedIn />}>
              <Route path="/link-sleeper" element={<LinkSleeperPage />} />
              <Route path="/account" element={<AccountPage />} />
            </Route>
          </Routes>
        </MyLeaguesProvider>
      </AuthProvider>
    </MemoryRouter>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

describe("account screens", () => {
  it("redirects a direct check-email visit without an address", async () => {
    renderAt("/sign-in/check-email", null);
    expect(
      await screen.findByRole("heading", { name: "What's your email?" }),
    ).toBeInTheDocument();
  });

  function verifyCalls() {
    return vi
      .mocked(fetch)
      .mock.calls.filter((call) => String(call[0]).endsWith("/api/auth/verify"));
  }

  it("strips the hash and does not verify until the button is tapped", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", `/sign-in/verify#token=${"a".repeat(43)}`);
    renderAt("/sign-in/verify", null, true);
    expect(
      await screen.findByRole("heading", { name: "You're almost in" }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe("");
    expect(verifyCalls()).toHaveLength(0);
    await user.click(
      screen.getByRole("button", { name: "Sign in to Fantasy Stat Nerds" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Link your Sleeper account" }),
    ).toBeInTheDocument();
    expect(verifyCalls()).toHaveLength(1);
  });

  it("signs out locally when logout fails", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (url.endsWith("/api/auth/logout")) {
        return Response.json({ error: "unavailable", message: "nope" }, { status: 503 });
      }
      if (url.endsWith("/api/me")) return Response.json(me(true));
      return new Response("{}", { status: 404 });
    });
    render(
      <MemoryRouter initialEntries={["/account"]}>
        <AuthProvider>
          <MyLeaguesProvider>
            <Routes>
              <Route path="/" element={<p>Home</p>} />
              <Route element={<RequireSignedIn />}>
                <Route path="/account" element={<AccountPage />} />
              </Route>
            </Routes>
          </MyLeaguesProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Home")).toBeInTheDocument();
  });

  it("redirects signed-out visitors away from account pages", async () => {
    renderAt("/account", null);
    expect(
      await screen.findByRole("heading", { name: "What's your email?" }),
    ).toBeInTheDocument();
  });
});
