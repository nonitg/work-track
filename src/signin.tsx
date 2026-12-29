import { useState } from "preact/hooks";
import { plural } from "./format";
import { pending, signIn } from "./store";

export function SignIn() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: Event) {
    event.preventDefault();
    setBusy(true);
    const problem = await signIn(passcode);
    setError(problem);
    setBusy(false);
    if (!problem && location.hash === "#/signin") location.hash = "#/";
  }

  return (
    <main class="signin">
      <h1 class="title">Work Track</h1>
      {pending.value > 0 && (
        <p>{plural(pending.value, "change")} kept on this phone. Sign in to sync.</p>
      )}
      <form onSubmit={submit}>
        <label for="passcode">Passcode</label>
        <input
          id="passcode"
          type="password"
          autocomplete="current-password"
          value={passcode}
          onInput={(event) => setPasscode(event.currentTarget.value)}
        />
        {error && <p role="alert">{error}</p>}
        <button class="button strong" disabled={busy || !passcode}>
          {busy ? "Signing in" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
