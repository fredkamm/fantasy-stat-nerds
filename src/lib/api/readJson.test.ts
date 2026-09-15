import { describe, expect, it } from "vitest";
import { readResponseJson } from "./readJson";

describe("readResponseJson", () => {
  it("parses JSON bodies", async () => {
    const response = new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
    await expect(readResponseJson(response)).resolves.toEqual({ ok: true });
  });

  it("maps Cloudflare HTML limit pages to a paid-plan message", async () => {
    const response = new Response(
      "<html>Error 1102: Worker exceeded resource limits</html>",
      {
        status: 500,
        headers: { "content-type": "text/html" },
      },
    );
    await expect(readResponseJson(response)).rejects.toThrow(/Workers Paid/);
  });
});
