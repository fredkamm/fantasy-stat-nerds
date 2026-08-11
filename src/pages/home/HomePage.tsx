import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { Button } from "../../components/ui/Button";
import { TextInput } from "../../components/ui/TextInput";

export function HomePage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      return;
    }
    void navigate(`/users/${encodeURIComponent(trimmed)}`);
  }

  return (
    <MainContainer narrow className="py-16 sm:py-24">
      <section className="space-y-8">
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-[0.16em] text-(--accent) uppercase">
            Sleeper statistics companion
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-(--text-primary) sm:text-5xl">
            Fantasy Stat Nerds
          </h1>
          <p className="max-w-xl text-lg text-(--text-secondary)">
            Dig into league history Sleeper does not surface well—head-to-head, playoffs,
            ownership, and manager records. Enter a username to begin.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex max-w-md flex-col gap-3">
          <TextInput
            label="Sleeper username"
            name="username"
            autoComplete="username"
            placeholder="e.g. statnerd42"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            hint="Public Sleeper data only. No login required."
          />
          <Button type="submit" className="w-full sm:w-auto">
            Look up user
          </Button>
        </form>
      </section>
    </MainContainer>
  );
}
