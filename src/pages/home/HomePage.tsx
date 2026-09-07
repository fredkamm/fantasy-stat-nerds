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
    <MainContainer narrow className="py-10 sm:py-16">
      <section className="mx-auto w-full max-w-md space-y-8 sm:space-y-10">
        <div className="space-y-3">
          <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight text-(--text-primary) sm:text-4xl">
            Sleeper fantasy stats & league history
          </h1>
          <p className="text-base text-(--text-secondary)">
            Enter a username to explore H2H, playoffs, drafts, and dynasty history.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="shadow-soft space-y-4 rounded-lg border border-(--border) bg-(--surface) p-4"
          noValidate
        >
          <TextInput
            label="Username"
            name="username"
            autoComplete="username"
            placeholder="your_sleeper_username"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              if (fieldError) setFieldError(undefined);
            }}
            error={fieldError}
            disabled={pending}
          />
          <Button type="submit" className="w-full font-semibold" disabled={pending}>
            {pending ? "Searching…" : "Find leagues"}
          </Button>
          <p className="text-center text-sm text-(--text-secondary)">
            Public Sleeper data · no account
          </p>
          {formError ? (
            <p className="text-center text-sm text-(--danger)" role="alert">
              {formError}
            </p>
          ) : null}
        </form>
      </section>
    </MainContainer>
  );
}
