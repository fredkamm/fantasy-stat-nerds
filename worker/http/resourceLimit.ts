export const WORKER_RESOURCE_LIMIT_MESSAGE =
  "This league's history needs more than the Workers Free plan allows (50 subrequests / 10ms CPU). Enable Workers Paid, then redeploy.";

export function isWorkerResourceLimitError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /too many subrequests|subrequest limit|exceeded.*cpu|resource limits/i.test(
    message,
  );
}
