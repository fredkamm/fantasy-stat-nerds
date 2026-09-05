import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { Button } from "../../components/ui/Button";
import { TextInput } from "../../components/ui/TextInput";
import { DiscoveryApiError, fetchDiscoveryByUsername } from "../../lib/api/discovery";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { DEFAULT_TITLE } from "../../lib/seo/site";
import { validateSleeperUsername } from "../../../shared/validation/username";

export function HomePage() {
  useDocumentTitle(DEFAULT_TITLE);
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);

    const validation = validateSleeperUsername(username);
    if (!validation.ok) {
      setFieldError(validation.message);
      return;
    }

    setFieldError(undefined);
    setPending(true);
    try {
      const discovery = await fetchDiscoveryByUsername(validation.username);
      void navigate(`/users/${encodeURIComponent(discovery.user.managerId)}`);
    } catch (error) {
      if (error instanceof DiscoveryApiError) {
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
      setPending(false);
    }
  }

  return (
    <MainContainer narrow className="py-16 sm:py-24">
      <section className="space-y-8">
        <div className="space-y-4">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-(--text-primary) sm:text-5xl">
            Fantasy Stat Nerds
          </h1>
          <p className="text-lg text-(--text-secondary)">
            Sleeper fantasy football stats and league history — enter a username to explore your
            leagues.
          </p>
          <p className="max-w-prose text-base text-(--text-secondary)">
            Head-to-head records, playoff history, draft picks, pick lineage, dynasty standings,
            and more. Free to use, no account required. Not affiliated with Sleeper.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex max-w-md flex-col gap-3 sm:flex-row sm:items-start"
          noValidate
        >
          <div className="min-w-0 flex-1">
            <TextInput
              label="Username"
              name="username"
              autoComplete="username"
              placeholder="Sleeper username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (fieldError) setFieldError(undefined);
              }}
              error={fieldError}
              disabled={pending}
            />
          </div>
          <Button
            type="submit"
            className="w-full shrink-0 sm:mt-6.5 sm:w-auto"
            disabled={pending}
          >
            {pending ? "Searching…" : "Find leagues"}
          </Button>
        </form>
        {formError ? (
          <p className="max-w-md text-sm text-(--danger)" role="alert">
            {formError}
          </p>
        ) : null}
      </section>
    </MainContainer>
  );
}
