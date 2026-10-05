import type { DiscoveryResponse } from "../../../shared/api/discovery";
import type {
  MeResponse,
  SendLinkResponse,
  VerifyResponse,
} from "../../../shared/api/account";
import { parseApiJson } from "./parseApiJson";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSendLink(value: unknown): value is SendLinkResponse {
  return isRecord(value) && value.ok === true;
}

function isVerify(value: unknown): value is VerifyResponse {
  return (
    isRecord(value) && (value.next === "/link-sleeper" || value.next === "/my-leagues")
  );
}

function isMe(value: unknown): value is MeResponse {
  return (
    isRecord(value) &&
    isRecord(value.user) &&
    isRecord(value.session) &&
    typeof value.proBillingEnabled === "boolean"
  );
}

function isDiscovery(value: unknown): value is DiscoveryResponse {
  return (
    isRecord(value) &&
    isRecord(value.user) &&
    Array.isArray(value.leagues) &&
    Array.isArray(value.notes)
  );
}

async function postJson<T>(
  path: string,
  body: unknown,
  guard: (value: unknown) => value is T,
  method = "POST",
): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson(response, guard);
}

export async function sendMagicLink(
  email: string,
  turnstileToken: string,
): Promise<SendLinkResponse> {
  return postJson("/api/auth/magic-link", { email, turnstileToken }, isSendLink);
}

export async function verifyMagicLink(token: string): Promise<VerifyResponse> {
  return postJson("/api/auth/verify", { token }, isVerify);
}

export async function verifySignInCode(
  email: string,
  code: string,
): Promise<VerifyResponse> {
  return postJson("/api/auth/verify-code", { email, code }, isVerify);
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  if (response.status === 204) return;
  await parseApiJson(response, (_value): _value is never => false);
}

export async function fetchMe(): Promise<MeResponse | null> {
  const response = await fetch("/api/me");
  if (response.status === 401) return null;
  return parseApiJson(response, isMe);
}

export async function saveSleeperLink(username: string): Promise<MeResponse> {
  return postJson("/api/me/sleeper-link", { username }, isMe, "PUT");
}

export async function fetchMyLeagues(): Promise<DiscoveryResponse> {
  const response = await fetch("/api/me/leagues");
  return parseApiJson(response, isDiscovery);
}
