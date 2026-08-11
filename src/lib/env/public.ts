/** Public Vite environment (safe to expose to the browser). */
export type PublicEnv = {
  appName: string;
};

export function getPublicEnv(): PublicEnv {
  return {
    appName: import.meta.env.VITE_APP_NAME ?? "Fantasy Stat Nerds",
  };
}
