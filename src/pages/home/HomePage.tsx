import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { TextInput } from "../../components/ui/TextInput";
import { fetchDiscoveryByUsername } from "../../lib/api/discovery";
import { ApiError } from "../../lib/api/parseApiJson";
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
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center px-4 py-10">
      <section className="mx-auto w-full max-w-xl space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-(--text-primary) sm:text-5xl">
            Fantasy Stat Nerds
          </h1>
          <p className="text-base text-(--text-secondary)">
            Look up a Sleeper username for league history.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          <div className="flex items-start gap-2 text-left">
            <div className="min-w-0 flex-1">
              <TextInput
                label="Sleeper username"
                labelClassName="sr-only"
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
              className="mt-0 shrink-0 font-semibold"
              disabled={pending}
            >
              {pending ? "Searching…" : "Search"}
            </Button>
          </div>
          <p className="text-sm text-(--text-secondary)">Not affiliated with Sleeper</p>
          {formError ? (
            <p className="text-sm text-(--danger)" role="alert">
              {formError}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
