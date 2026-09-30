import { StrictMode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import type { MeResponse } from "../../../shared/api/account";
import { AuthProvider } from "../../lib/auth/AuthProvider";
import { MyLeaguesProvider } from "../../lib/auth/MyLeaguesProvider";
import { clearSignInEmail, writeSignInEmail } from "../../lib/auth/signInEmail";
import { AccountPage } from "./AccountPage";
import { CheckEmailPage } from "./CheckEmailPage";
import { LinkExpiredPage } from "./LinkExpiredPage";
import { LinkSleeperPage } from "./LinkSleeperPage";
import { MyLeaguesPage } from "./MyLeaguesPage";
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

function discovery(username = "ada", leagues = 2) {
  return {
    user: {
      managerId: "99",
      username,
      displayName: username,
      avatar: null,
      avatarUrl: "https://example.test/a.png",
    },
    nflSeason: "2025",
    previousNflSeason: "2024",
    leagues: Array.from({ length: leagues }, (_, index) => ({
      leagueSeasonId: `league-${index + 1}`,
      name: `League ${index + 1}`,
      season: "2025",
      status: null,
      sport: "nfl",
      totalRosters: 12,
      avatar: null,
      avatarUrl: null,
      leagueType: "Redraft",
      previousLeagueSeasonId: null,
      displayOrder: null,
      fromAdjacentSeason: false,
      seasonsParticipated: null,
      leagueAgeYears: null,
      championships: null,
      runnerUpFinishes: null,
      participationSeasons: null,
      receptionScoring: null,
      isSuperflex: null,
      isTePremium: null,
    })),
    notes: [],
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
    if (url.endsWith("/api/me/sleeper-link")) {
      session = me(true);
      return Response.json(session);
    }
    if (url.endsWith("/api/auth/logout")) {
      session = null;
      return new Response(null, { status: 204 });
    }
    if (url.endsWith("/api/me") && (!init?.method || init.method === "GET")) {
      return session ? Response.json(session) : new Response("{}", { status: 401 });
    }
    if (url.endsWith("/api/me/leagues")) return Response.json(discovery("ada", 7));
    if (url.includes("/api/discovery/by-username/")) {
      if (url.endsWith("/missing")) {
        return Response.json(
          { error: "not_found", message: "Not found" },
          { status: 404 },
        );
      }
      return Response.json(discovery("ada", 2));
    }
    if (url.endsWith("/api/auth/magic-link")) {
      return Response.json({ ok: true, surprise: "ignored" });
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
            <Route path="/sign-in/expired" element={<LinkExpiredPage />} />
            <Route element={<RequireSignedIn />}>
              <Route path="/link-sleeper" element={<LinkSleeperPage />} />
              <Route path="/my-leagues" element={<MyLeaguesPage />} />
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
  it("blocks an invalid email before calling the server", async () => {
    const user = userEvent.setup();
    renderAt("/sign-in", null);
    expect(
      await screen.findByRole("heading", { name: "What's your email?" }),
    ).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Email" }), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Email me a link" }));
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(
      vi.mocked(fetch).mock.calls.some((call) => String(call[0]).includes("magic-link")),
    ).toBe(false);
  });

  it("sends a link and shows the same check-email copy", async () => {
    const user = userEvent.setup();
    renderAt("/sign-in", null);
    await screen.findByRole("heading", { name: "What's your email?" });
    await user.type(screen.getByRole("textbox", { name: "Email" }), "Ada@Example.com");
    await user.click(screen.getByRole("button", { name: "Email me a link" }));
    expect(
      await screen.findByRole("heading", { name: "Check your email" }),
    ).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText(/15 minutes/)).toBeInTheDocument();
  });

  it("shows the rate-limit notice and re-enables the button", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (url.endsWith("/api/me")) return new Response("{}", { status: 401 });
      if (url.endsWith("/api/auth/magic-link")) {
        return Response.json(
          { error: "rate_limit", message: "different server copy" },
          { status: 429, headers: { "Retry-After": "1" } },
        );
      }
      return new Response("{}", { status: 404 });
    });
    render(
      <MemoryRouter initialEntries={["/sign-in"]}>
        <AuthProvider>
          <MyLeaguesProvider>
            <SignInPage />
          </MyLeaguesProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "What's your email?" });
    await user.type(screen.getByRole("textbox", { name: "Email" }), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a link" }));
    expect(
      await screen.findByText("Too many link requests. Try again in about an hour."),
    ).toBeInTheDocument();
    expect(screen.queryByText("different server copy")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Email me a link" })).toBeDisabled();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(screen.getByRole("button", { name: "Email me a link" })).toBeEnabled();
    expect(
      screen.queryByText("Too many link requests. Try again in about an hour."),
    ).not.toBeInTheDocument();
  });

  it("resends, then clears the email when switching addresses", async () => {
    const user = userEvent.setup();
    writeSignInEmail("ada@example.com");
    renderAt("/sign-in/check-email", null);
    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resend link" }));
    expect(await screen.findByText("We sent a new link.")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Use a different email" }));
    expect(
      await screen.findByRole("heading", { name: "What's your email?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("");
  });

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

  it("posts the verify token once when the button is double-tapped", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", `/sign-in/verify#token=${"c".repeat(43)}`);
    renderAt("/sign-in/verify", null, true);
    const button = await screen.findByRole("button", {
      name: "Sign in to Fantasy Stat Nerds",
    });
    await user.dblClick(button);
    expect(
      await screen.findByRole("heading", { name: "Link your Sleeper account" }),
    ).toBeInTheDocument();
    expect(verifyCalls()).toHaveLength(1);
  });

  it("sends a used link to the request-a-new-one screen", async () => {
    const user = userEvent.setup();
    writeSignInEmail("ada@example.com");
    installFetch((url) => {
      if (url.endsWith("/api/me")) return new Response("{}", { status: 401 });
      if (url.endsWith("/api/auth/verify")) {
        return Response.json(
          { error: "link_invalid", message: "This link no longer works." },
          { status: 410 },
        );
      }
      return new Response("{}", { status: 404 });
    });
    window.history.replaceState(null, "", `/sign-in/verify#token=${"b".repeat(43)}`);
    render(
      <StrictMode>
        <MemoryRouter initialEntries={["/sign-in/verify"]}>
          <AuthProvider>
            <MyLeaguesProvider>
              <Routes>
                <Route path="/sign-in/verify" element={<VerifySignInPage />} />
                <Route path="/sign-in/expired" element={<LinkExpiredPage />} />
              </Routes>
            </MyLeaguesProvider>
          </AuthProvider>
        </MemoryRouter>
      </StrictMode>,
    );
    await user.click(
      await screen.findByRole("button", { name: "Sign in to Fantasy Stat Nerds" }),
    );
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Email me a new link" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("ada@example.com");
    expect(verifyCalls()).toHaveLength(1);
  });

  it("sends a missing token to the expired screen without a request", async () => {
    renderAt("/sign-in/verify", null, true);
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" }),
    ).toBeInTheDocument();
    expect(verifyCalls()).toHaveLength(0);
  });

  it("links a Sleeper username from the match card", async () => {
    const user = userEvent.setup();
    renderAt("/link-sleeper", me(false));
    expect(await screen.findByText("Step 2 of 2")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Sleeper username" }), "ada");
    await user.click(screen.getByRole("button", { name: "Find my leagues" }));
    expect(await screen.findByText("2 leagues found")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Not you? Try another username" }),
    );
    expect(screen.queryByText("2 leagues found")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Find my leagues" }));
    expect(await screen.findByText("2 leagues found")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "That's me, link it" }));
    expect(
      await screen.findByRole("heading", { name: "My leagues" }),
    ).toBeInTheDocument();
    expect(screen.getByText("League 1")).toBeInTheDocument();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter((call) => String(call[0]).endsWith("/api/me/leagues")),
    ).toHaveLength(1);
  });

  it("shows a field error when the username is missing", async () => {
    const user = userEvent.setup();
    renderAt("/link-sleeper", me(false));
    await screen.findByText("Step 2 of 2");
    await user.type(screen.getByRole("textbox", { name: "Sleeper username" }), "missing");
    await user.click(screen.getByRole("button", { name: "Find my leagues" }));
    expect(
      await screen.findByText("We couldn't find that Sleeper username."),
    ).toBeInTheDocument();
  });

  it("hides the step label when Sleeper is already linked", async () => {
    renderAt("/link-sleeper", me(true));
    expect(
      await screen.findByRole("heading", { name: "Link your Sleeper account" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Step 2 of 2")).not.toBeInTheDocument();
  });

  it("asks an unlinked account to link Sleeper on My leagues", async () => {
    renderAt("/my-leagues", me(false));
    expect(
      await screen.findByRole("heading", { name: "Link Sleeper to see your leagues" }),
    ).toBeInTheDocument();
  });

  it("shows account identity and signs out", async () => {
    const user = userEvent.setup();
    renderAt("/account", me(true));
    expect(await screen.findByRole("heading", { name: "ada" })).toBeInTheDocument();
    expect(screen.getByText("FREE")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(await screen.findByText("7 leagues linked")).toBeInTheDocument();
    expect(screen.getByText("Stays signed in for 30 days")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Change" })).toHaveAttribute(
      "href",
      "/link-sleeper",
    );
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Home")).toBeInTheDocument();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some((call) => String(call[0]).endsWith("/api/auth/logout")),
    ).toBe(true);
  });

  it("signs out locally when logout fails", async () => {
    const user = userEvent.setup();
    installFetch((url) => {
      if (url.endsWith("/api/auth/logout")) {
        return Response.json({ error: "unavailable", message: "nope" }, { status: 503 });
      }
      if (url.endsWith("/api/me")) return Response.json(me(true));
      if (url.endsWith("/api/me/leagues")) return Response.json(discovery("ada", 7));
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
