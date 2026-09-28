import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import type { DiscoveryResponse } from "../../../shared/api/discovery";
import { validateSleeperUsername } from "../../../shared/validation/username";
import { saveSleeperLink } from "../../lib/api/account";
import { fetchDiscoveryByUsername } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
import { useAuth } from "../../lib/auth/useAuth";
import { useMyLeagues } from "../../lib/auth/useMyLeagues";
import { Button } from "../ui/Button";
import { TextInput } from "../ui/TextInput";
import { SleeperMatchCard } from "./SleeperMatchCard";

const fieldClass =
  "min-h-11.5 focus:border-(--accent) focus:ring-3 focus:ring-(--accent-soft)";

export function SleeperUsernameForm({
  afterSave,
}: {
  afterSave: "my-leagues" | "account" | "stay";
}) {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const { refresh: refreshLeagues } = useMyLeagues();
  const inputRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [match, setMatch] = useState<DiscoveryResponse | null>(null);
  const [pending, setPending] = useState(false);

  function resetMatch() {
    setMatch(null);
    setError(undefined);
    inputRef.current?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (match) {
      const canonical = match.user.username?.trim() || username.trim();
      setPending(true);
      setError(undefined);
      try {
        await saveSleeperLink(canonical);
        await refresh();
        await refreshLeagues();
        if (afterSave === "my-leagues") navigate("/my-leagues");
        if (afterSave === "account") navigate("/account");
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't link that account.");
      } finally {
        setPending(false);
      }
      return;
    }

    const parsed = validateSleeperUsername(username);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }

    setPending(true);
    setError(undefined);
    try {
      setMatch(await fetchDiscoveryByUsername(parsed.username));
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.code === "not_found")) {
        setError("We couldn't find that Sleeper username.");
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("We couldn't find that Sleeper username.");
      }
    } finally {
      setPending(false);
    }
  }

  const matchedName = match?.user.username?.trim() || username.trim();

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <TextInput
        ref={inputRef}
        label="Sleeper username"
        name="username"
        placeholder="Sleeper username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={username}
        onChange={(event) => {
          setUsername(event.target.value);
          if (match) setMatch(null);
        }}
        error={error}
        className={fieldClass}
      />
      {match ? (
        <SleeperMatchCard
          username={matchedName}
          avatarUrl={match.user.avatarUrl}
          leagueCount={match.leagues.length}
        />
      ) : null}
      <Button
        type="submit"
        className="min-h-11.5 w-full font-extrabold"
        disabled={pending}
        aria-busy={pending || undefined}
      >
        {match ? "That's me, link it" : "Find my leagues"}
      </Button>
      {match ? (
        <button
          type="button"
          className="min-h-touch w-full text-sm font-bold text-(--accent)"
          onClick={resetMatch}
        >
          Not you? Try another username
        </button>
      ) : null}
    </form>
  );
}
