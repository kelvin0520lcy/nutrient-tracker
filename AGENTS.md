# Contributor guide

Read [the project overview](README.md) and [architecture](docs/architecture.md). Map changes to a [delivery item](docs/roadmap.md) and state the expected result and any new dependencies, permissions, costs or schema changes.

- Kelvin reviews and controls pushes to testing and production. Keep implementation local unless explicitly directed. Never commit private diary data, images, exports, signing material or service credentials.
- Keep routes thin, features independent and shared nutrition logic pure. Compose native adapters in bootstrap. Run the boundary check as part of lint.
- Keep database migrations ordered and immutable once shipped. Protect existing diaries from key replacement, schema downgrades and partial writes. Only explicit confirmation writes a draft.
- Add a regression or acceptance test before fixing behaviour. Use synthetic cases. Run `npm run check` and relevant native flows. Record gaps, failures and recovery steps in the handoff.
- Keep setup and release guidance current. Include a decision record for changes to data ownership, compatibility or major dependencies. No live model calls in CI.
