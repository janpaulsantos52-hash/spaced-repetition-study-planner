# Spaced Repetition Study Planner — Cloudflare-ready

This copy is prepared for deployment as a React/Vite SPA on Cloudflare Workers Static Assets.

## Cloudflare Workers Builds settings

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root/path: `/`
- Environment variables: none required by this project

The `wrangler.jsonc` file configures the Vite output in `dist/` and SPA fallback routing so routes such as `/library`, `/calendar`, `/statistics`, and `/guide` load correctly.

## Local commands

- `npm run build` — create the production build
- `npm run deploy` — build and deploy with Wrangler (when Wrangler is available)

Do not upload `node_modules/` or `dist/` to GitHub; they are generated locally/build-time folders.
