Read `README.md` first. It covers the architecture, the sync model and the data traps.

- No code comments. Put lasting knowledge in the README and enforce rules with types, constraints or tests.
- Keep the app instant: every interaction updates local state first and never waits for the network.
- Every change sent to the server must be safe to repeat.
- This repository is public. Never commit real training data, body data or secrets.
- Before pushing, run `npm run check`.
