# Contributing to PhoLabs

Thank you for considering contributing to **PhoLabs**. Contributions of all kinds—bug reports, documentation improvements, UI polish, and code changes—are welcome.

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all project interactions.

---

## Development Setup

1. **Prerequisites:** Node.js 20+ and npm.
2. **Fork and clone** the repository:

   ```bash
   git clone https://github.com/<your-username>/PhoLabs.git
   cd PhoLabs
   npm install
   ```

3. **Create local secrets** (never commit `.dev.vars`):

   ```bash
   node scripts/init-dev-vars.mjs admin "local-dev-password"
   ```

4. **Initialize the local D1 database:**

   ```bash
   npm run db:migrate:local
   ```

5. **Run the development server:**

   ```bash
   npm run dev
   ```

---

## Working on Changes

### Branching
Create a focused branch from `main` for each change, for example:
- `feat/<short-description>` for new features
- `fix/<short-description>` for bug fixes
- `docs/<short-description>` for documentation updates

### Code & Architecture Conventions
- **TypeScript strictness:** Keep both client (`tsconfig.json`) and Worker (`tsconfig.worker.json`) type-clean.
- **UI primitives:** Reuse shared components under `src/components/ui/` (`UiButton`, `UiInput`, `UiSelect`, `UiDialog`, `UiAlertDialog`, `UiSwitch`, `UiAccordion`, `UiTabs`) rather than introducing native browser popups (`window.alert` / `window.confirm`) or ad-hoc modal wrappers.
- **UI copy:** User-facing text in the storefront and `/admin` is written in natural Vietnamese without exposing internal infrastructure terminology.
- **Database changes:** Add new sequential SQL files under `migrations/` (e.g. `0006_<name>.sql`) rather than editing already-applied migrations.
- **Secrets safety:** Never commit `.dev.vars`, API keys, OAuth secrets, or production credentials.

### Commit Messages
Conventional-style prefixes (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`) are encouraged and match existing repository history.

---

## Verification Before Opening a Pull Request

Run the following checks locally before submitting your PR:

```bash
npm run typecheck
npm run build
```

If your change adds or modifies a D1 migration, also verify:

```bash
npm run db:migrate:local
```

When changing API routes or UI flows, verify the behavior against the running local server (`npm run dev`) and document what you tested in the PR description.

---

## Reporting Bugs & Requesting Features

- **Bug reports:** Use the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.yml) and include reproduction steps, expected vs. actual behavior, and browser/OS details. Never include passwords, cookies, or secrets.
- **Feature requests:** Use the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.yml) and explain the user problem your proposal solves.
- **Security issues:** Do **not** open a public issue. Follow [SECURITY.md](SECURITY.md).
