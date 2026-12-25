# Engineering, review and release

[Overview](../README.md) · [Architecture](architecture.md) · [Backlog](roadmap.md) · [Pilot gates](pilot.md)

## One change at a time

1. Codex takes the next ready [backlog item](roadmap.md), describes the observable change and identifies affected modules, dependencies, permissions, migrations and cost.
2. Add a failing example for the behaviour or defect first where practical. Implement the smallest complete path, including errors, accessibility and tests. Keep unrelated cleanup separate.
3. Run affected checks and then the full applicable suite. Inspect the complete diff, untracked files, dependency locks and generated output. Update the setup guide, decision history and backlog status with the code.
4. Prepare a local review packet. Kelvin reviews and controls the push. If checks fail, Codex investigates, fixes and reruns them. Do not mark a skipped check as a pass.

### Review packet for each change

```text
Backlog ID and user-visible outcome
Changed files and why each module changed
How to reproduce the result, with synthetic inputs and expected output
Checks run, actual results, platform and build identifier
Checks skipped, blockers and remaining release risk
Dependency, permission, privacy, schema and spending impact
Rollback procedure and evidence
Recommendation for review, testing or production
```

## Developer setup and quality gates

The initial environment inspection found Node 20.20.2, npm 11.15.0, Xcode and Android SDK tooling. CocoaPods, Maestro, Deno, Docker and the Supabase CLI were absent from the shell path. This is a discovery snapshot, not a compatibility test. F01 selects a supported Node/Expo/React Native combination, pins versions and proves a clean install. Resolve native build prerequisites first. Add gateway tools with S03.

Phase 1 implements the local checks, device flow and dry run below. Run `npm run test:cipher` separately with a C compiler and macOS system frameworks or Linux OpenSSL headers. Later checks join the suite as their feature lands.

| Proposed command | Required proof | First available |
| --- | --- | --- |
| `npm ci` and `npm run check` | Clean lockfile install, formatting, lint, forbidden imports, cycles, strict types, Jest and React Native Testing Library tests. Add checks below as their modules land | F01 |
| `npm run test:db` | Real SQLite, fresh and upgraded fixtures, foreign keys, transaction failure, idempotency, snapshot stability and restore | F03 onward |
| `npm run test:device` | Maestro flows on native builds, offline restart, edit, delete and later camera and recovery cases. Record OS, device, build and evidence | F04 onward |
| `npm run check:contracts` | Regenerate schemas and fail on drift. Replay valid and invalid fixtures in mobile and Deno | S02 onward |
| `npm run test:gateway` | Deno tests and disposable local Supabase integration including SQL permissions, races, duplicate requests, expiry and mocked provider failures | S03 onward |
| `npm run eval:dry` | Synthetic benchmark, split integrity, aggregation and failure accounting with network disabled | E01 onward |

Use one clean-checkout CI workflow with separate fast and integration jobs. Run device tests on suitable runners or attach local native evidence to the candidate. A host SQLite test cannot prove encryption on a phone. Keep CI permissions read-only, pin third-party actions by full commit SHA, never expose signing or production credentials to pull requests, and use fake identities and synthetic media. No paid calls in CI. Use required checks where available and retain the owner review packet for solo review.

### Maintainability rules

- Use strict TypeScript, explicit public return types at module boundaries, typed errors and named units. Keep a test beside the rule it protects. Add cross-feature scenarios in the integration suite.
- Prefer direct functions and ordinary React state for drafts. Introduce an interface at an external dependency or a real variation point. Avoid global mutable caches of confirmed totals.
- Add a dependency only with a stated need, maintenance and licence review, native compatibility check and lockfile diff. Review upgrades in isolated changes. Recheck dependencies and supported platforms before each release.
- Keep secrets, real photos, private labels, exports, databases and evaluation inputs outside version control. Add ignore rules and scanning in F01. Document only placeholder configuration.
- Provide one contributor entry point with setup, test commands, a worked change and troubleshooting. Record owners by module responsibility so a new contributor can follow a feature from route to test.

## Data protection and recovery

**Encrypted startup.** Build a native development client with SQLCipher enabled. Verify `PRAGMA cipher_version` before persisting anything, then key the database and verify a read. Fail closed on unavailable encryption. Expo documents that a missing SQLCipher build can silently ignore the key and that Expo Go lacks SQLCipher support. See [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/#sqlcipher).

**Key lifecycle.** Generate a random installation key using the platform secure random generator. Store it in SecureStore. Distinguish a new installation from a present database with a missing, inaccessible or incorrect key. Preserve the existing file on failure and offer retry or validated restore. Test stale iOS Keychain entries and Android backup exclusions according to [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/#data-persistence). Exclude unmanaged diary and temporary files from automatic backup. Verify reset clears keys, database sidecars, sessions, caches and temporary files.

**Migrations.** Keep applied migrations immutable, ordered and transactional where supported. Add compatible fields before changing readers. Test fresh, oldest supported and previous-version fixtures, failed migration, low storage and interrupted startup. Refuse an unknown newer schema without modifying it. Record the oldest compatible reader on every release.

**Restore.** Warn that exported JSON and CSV contain private data. CSV is for reporting only. Validate JSON format, size, IDs, references, quantities and totals in a separate encrypted store. Present a summary before replacement. Close connections, checkpoint writes and switch stores using a recoverable marker. Retain a validated previous copy until the replacement reopens successfully. Simulate interruption at each step. Never silently erase a diary to fix startup. A new login does not restore it.

## Paid scan controls

- **Identity.** Require a valid user JWT and server-side allowlist. Derive the user from verified claims. Keep platform JWT checks enabled and verify the chosen signing configuration against [Supabase user authentication](https://supabase.com/docs/guides/functions/auth). Deny client writes to usage tables, isolate reads and restrict privileged operations to the gateway. Test two users and an anonymous caller.
- **Privacy.** Keep provider and privileged database keys server-side. Treat notes and image text as untrusted data. Give the model no tools or write access. Use foreground Responses requests with `store: false`. Disclose possible provider retention before upload. [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) distinguish stored responses from abuse monitoring, which can retain content for up to 30 days by default with exceptions.
- **Limits.** Proposed limits are six interactive requests per user per Singapore calendar day, 200 separately authorised evaluation calls per campaign and US$5 total per month across paid environments and evaluation. Use Singapore month boundaries and integer microdollars. Route all paid traffic through one authoritative ledger. Testing uses mocks by default. No user-controlled evaluation bypass.
- **Reservation.** Check the kill switch, verified prices, model version and conservative input/output cost bound. In one server transaction claim a unique user/request pair, lock applicable counters in fixed order, reject any exceeded limit and reserve the maximum cost. Never call the model if a bound is missing. Commit before network I/O. Concurrent callers competing for one remaining slot must produce one provider attempt.
- **Settlement.** Settle once from reported usage against the original period. Release only proven unused funds. Keep ambiguous charges reserved for reconciliation. Duplicate IDs return status without replaying the provider. Alert at 80% including reservations and stop before exceeding the ceiling. Block new calls if accounting cannot be trusted. The ceiling only covers this gateway.
- **Retention.** Keep minimum status, request ID, owner, model, usage, charge and expiry. No images, prompts, tokens, notes, diary rows or raw responses in logs. Purge request metadata after 30 days. Reconcile outstanding charges before expiry or preserve an anonymous conservative aggregate. Verify account deletion, retention jobs and log redaction before expansion.

## Promotion and rollback

| Stage | Trigger and isolation | Evidence to advance |
| --- | --- | --- |
| Local | Codex prepares a change with disposable data, no cloud requirement | Reviewed diff, passing applicable checks, known gaps and recovery steps |
| Testing | Kelvin pushes the reviewed revision to the testing channel. Use a separate app ID, database, key namespace, credentials and backend environment | CI repeats checks. Record commit, build ID, config fingerprint, schema versions, native smoke results and rollback compatibility |
| Private production | Kelvin explicitly promotes the tested revision. Build from the same commit with reviewed production configuration and signing. Keep paid scans disabled until separately qualified | Compare manifests, verify the signed production candidate, recheck offline startup, backup and feature flags. Record release outcome |

Codex prepares the workflows and release notes. Keep deployment credentials out of normal CI. Select concrete branch names, identifiers, signing and distribution channels when the repository and target devices are known. A failed gate stops promotion of the affected feature.

**If a release fails** — Disable scans immediately for provider, cost or privacy failures. Preserve offline entry. For app regressions, stop distribution and return to the last compatible build only after checking schema compatibility. Otherwise ship a forward fix. For a migration incident preserve the original, test recovery on a disposable copy and require explicit approval before replacing user data. Never assume a binary downgrade undoes a database migration.
