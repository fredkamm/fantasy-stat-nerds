export {};

declare global {
  interface Env {
    TURNSTILE_SECRET_KEY?: string;
  }
}
