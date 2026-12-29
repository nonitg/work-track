import { Component, type ComponentChildren } from "preact";
import { plural } from "./format";
import { pending, reloadFromServer } from "./store";

type CrashState = { error: Error | null };

export class CrashScreen extends Component<{ children: ComponentChildren }, CrashState> {
  state: CrashState = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Screen crashed", error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main class="crash">
        <h1 class="title small">This screen stopped working</h1>
        <p>{error.message}</p>
        {pending.value > 0 && <p>{plural(pending.value, "change")} still kept on this phone.</p>}
        <button class="button strong" onClick={reloadFromServer}>Reload from server</button>
      </main>
    );
  }
}
