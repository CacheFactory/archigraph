# Contributing

Thanks for considering a contribution. Bug reports, feature requests, and
pull requests are all welcome.

## Code of conduct

This project follows the [Contributor Covenant](./CODE_OF_CONDUCT.md). By
participating you agree to abide by its terms.

## Getting set up

```sh
git clone <your fork>
cd archigraph-viewer
npm install
cp settings.example.yaml settings.yaml   # add your Anthropic API key
npm run dev                              # Electron + Vite in dev mode
```

The web build can be tested with `npm run build:web && npx vite preview`.

## Reporting bugs

Open an issue using the **Bug report** template. Include:

- What you did
- What you expected to happen
- What actually happened
- Environment (OS, Node version, whether you're running desktop or web build)
- Steps to reproduce, ideally with a minimal `archigraph.yaml` / `schema.yaml`

## Proposing features

Open an issue using the **Feature request** template before starting
significant work. For small additions, a pull request directly is fine.

## Pull requests

1. Fork the repo and create a topic branch off `main`.
2. Make focused, single-purpose commits with clear messages.
3. Run `npm run lint` and confirm `npm run build` succeeds.
4. Open the PR using the template. Link any related issue.
5. Be responsive to review feedback.

### Style

- TypeScript strict mode. No `any` unless genuinely unavoidable.
- ESLint is the source of truth for formatting/lint rules.
- Prefer small, composable components over large ones.
- New schema or graph behaviour should be exercised by the bundled sample
  `archigraph.yaml` / `schema.yaml`.

### Scope

- Keep PRs focused — one concern per PR. Don't bundle unrelated refactors.
- New dependencies should be justified in the PR description.
- Breaking changes to the `.yaml` format must include a migration note.

## Security

If you find a security issue, please **do not** open a public issue. Email
the maintainer (see `CODE_OF_CONDUCT.md` for contact). We aim to respond
within a few days.

## License

By contributing you agree that your contributions will be licensed under the
project's [MIT License](./LICENSE).
