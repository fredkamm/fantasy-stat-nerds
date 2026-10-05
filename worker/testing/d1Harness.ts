/* Generated Worker types are ambient. Importing them would turn the file into a module. */
/* eslint-disable @typescript-eslint/triple-slash-reference */
/// <reference path="../../worker-configuration.d.ts" />
/// <reference path="../stripe-secret.d.ts" />
/// <reference path="../turnstile-secret.d.ts" />
/* eslint-enable @typescript-eslint/triple-slash-reference */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { getPlatformProxy } from "wrangler";

export async function createAuthDb(): Promise<{
  env: Env;
  dispose: () => Promise<void>;
}> {
  const proxy = await getPlatformProxy<Env>({
    configPath: path.resolve("wrangler.jsonc"),
    persist: false,
  });
  const dir = path.resolve("worker/db/migrations");
  const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), "utf8");
    const statements = sql
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await proxy.env.DB.prepare(statement).run();
    }
  }
  return { env: proxy.env, dispose: () => proxy.dispose() };
}
