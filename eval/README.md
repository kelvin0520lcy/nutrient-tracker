# Private benchmark protocol

Run `npm run eval:dry` to check synthetic split sizes and reporting. It makes no provider calls. A deliberate six failures test the denominator. These are simulated cases, never pilot results.

Keep a private JSON array outside the repository. Each entry needs a unique pseudonymous `id`, a `family` shared by related recipes and repeated images, a group (`packaged`, `home`, `single`, `mixed`) and split (`dev`, `held`). Call `validate(cases)` before any comparison. Keep weights, reference values, consent and media separately as described in the [pilot protocol](../docs/pilot.md).

Time from the first logging action to visible confirmation. Include corrections and waits. Record elapsed milliseconds, task type, completion, edits, taps, build and device. Count abandonment as an attempt. Never tune against held-out cases.
