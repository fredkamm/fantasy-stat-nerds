import { useEffect, useState, type FormEvent } from "react";
import type { DiscoveryResponse } from "../../../shared/api/discovery";
import { fetchDiscoveryByUsername } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { rememberFocusUserId } from "../../lib/discovery/focusUser";
import { DEFAULT_TITLE } from "../../lib/seo/site";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { validateSleeperUsername } from "../../../shared/validation/username";
import { isPageAbort, trackPageRequest } from "../../lib/pageLoad";
import { FinaleSection, HeroSection, type BoardPhase } from "./HeroSection";
import { ToolPlaybook } from "./ToolPlaybook";
import "./home.css";

export function HomePage() {
  useDocumentTitle(DEFAULT_TITLE);
  const [username, setUsername] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [dealKey, setDealKey] = useState(0);
  const [search, setSearch] = useState<{ username: string; id: number } | null>(null);

  const phase: BoardPhase = pending ? "pulling" : result ? "found" : "idle";

  useEffect(() => {
    if (!search) return;
    let cancelled = false;
    const request = trackPageRequest();
    const signal = request.signal;
    void (async () => {
      try {
        const discovery = await fetchDiscoveryByUsername(search.username, signal);
        if (cancelled || signal.aborted) return;
        rememberFocusUserId(discovery.user.managerId);
        setResult(discovery);
        setDealKey((value) => value + 1);
      } catch (error) {
        if (cancelled || isPageAbort(error) || signal.aborted) return;
        setResult(null);
        if (error instanceof ApiError) {
          if (error.code === "not_found") {
            setFormError("No Sleeper user found with that username.");
          } else if (error.code === "invalid_input") {
            setFieldError(error.message);
          } else if (error.code === "unavailable" || error.status === 503) {
            setFormError("Sleeper is temporarily unavailable. Try again in a moment.");
          } else {
            setFormError(error.message);
          }
        } else {
          setFormError("Lookup failed. Check your connection and try again.");
        }
      } finally {
        request.finish();
        if (!cancelled && !signal.aborted) setPending(false);
      }
    })();
    return () => {
      cancelled = true;
      request.abort();
    };
  }, [search]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const validation = validateSleeperUsername(username);
    if (!validation.ok) {
      setFieldError(validation.message);
      return;
    }

    setFieldError(undefined);
    setResult(null);
    setPending(true);
    setSearch({ username: validation.username, id: Date.now() });
  }

  return (
    <>
      <HeroSection
        username={username}
        onUsername={(value) => {
          setUsername(value);
          if (fieldError) setFieldError(undefined);
          if (formError) setFormError(undefined);
        }}
        onSubmit={onSubmit}
        pending={pending}
        fieldError={fieldError}
        formError={formError}
        phase={phase}
        foundCount={result?.leagues.length ?? 0}
        leagues={result?.leagues ?? null}
        notes={result?.notes ?? []}
        user={result?.user ?? null}
        dealKey={dealKey}
      />
      <ToolPlaybook />
      <FinaleSection />
    </>
  );
}
