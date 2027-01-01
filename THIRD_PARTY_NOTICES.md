# Third-Party Notices

PhoLabs builds upon the following direct third-party packages. Versions and SPDX license identifiers listed below were verified against the installed `node_modules/*/package.json` metadata in this repository.

## Production Dependencies

| Package | Resolved Version | License (SPDX) |
|---|---|---|
| `@astrojs/cloudflare` | `12.6.13` | `MIT` |
| `@astrojs/react` | `4.4.2` | `MIT` |
| `@tailwindcss/vite` | `4.3.5` | `MIT` |
| `@ui-sdk/core` | `0.1.0-beta.13` | `Apache-2.0` |
| `@ui-sdk/react` | `0.1.0-beta.13` | `Apache-2.0` |
| `astro` | `5.18.1` | `MIT` |
| `hono` | `4.13.28` | `MIT` |
| `lucide-react` | `0.511.0` | `ISC` |
| `marked` | `15.0.12` | `MIT` |
| `react` | `19.3.1` | `MIT` |
| `react-dom` | `19.3.1` | `MIT` |
| `react-router-dom` | `7.18.8` | `MIT` |
| `tailwindcss` | `4.3.5` | `MIT` |
| `zod` | `4.6.7` | `MIT` |

## Development Dependencies

| Package | Resolved Version | License (SPDX) |
|---|---|---|
| `@astrojs/check` | `0.9.12` | `MIT` |
| `@types/node` | `22.20.8` | `MIT` |
| `@types/react` | `19.3.4` | `MIT` |
| `@types/react-dom` | `19.3.0` | `MIT` |
| `typescript` | `5.9.3` | `Apache-2.0` |
| `wrangler` | `4.172.1` | `MIT OR Apache-2.0` |

## Notes

- Transitive dependencies and their complete license texts are recorded in `package-lock.json` and installed inside `node_modules/`.
- Generated `worker-configuration.d.ts` includes runtime type declarations carrying copyright notices from Cloudflare and Microsoft Corporation under `Apache-2.0`.
- External runtime services optionally integrated by operators include Cloudflare Workers/D1/R2, Google OAuth 2.0 / OpenID Connect, and the GitHub REST API.
