// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { installAuthFixture } from "../testing/authFixture";

const auth = installAuthFixture();

describe("development links", () => {
  it("prints the link only for the exact development environment", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const now = 2_200_000_000_000;
    const closed = [
      "production",
      undefined,
      "",
      "staging",
      "Development",
      "dev",
      " development ",
    ] as const;
    for (const [index, environment] of closed.entries()) {
      fetchMock.mockClear();
      log.mockClear();
      const response = await auth.sendLink(
        `gate${index}@example.com`,
        now,
        `198.51.100.${110 + index}`,
        environment,
      );
      expect(await response.json()).toEqual({ ok: true });
      expect(log.mock.calls.join(" ")).not.toContain("/sign-in/verify");
      expect(fetchMock).toHaveBeenCalled();
      const init = fetchMock.mock.calls.at(-1)?.[1];
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-key");
    }

    fetchMock.mockClear();
    log.mockClear();
    const dev = await auth.sendLink(
      "dev-only@example.com",
      now,
      "198.51.100.120",
      "development",
    );
    const body = (await dev.json()) as { devLink?: string };
    expect(body.devLink).toContain("/sign-in/verify#token=");
    expect(log).toHaveBeenCalledWith(body.devLink);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("wrangler config", () => {
  it("does not commit the Resend key", () => {
    const config = readFileSync(path.resolve("wrangler.jsonc"), "utf8");
    expect(config).not.toContain("RESEND_API_KEY");
  });
});
