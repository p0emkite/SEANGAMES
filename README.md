# SEANGAMES · Arcade v0.3.1

3D arcade space prototype. Babylon.js + Vite, optional Havok initialization. Machines are procedural placeholders; no actual prize draws, accounts or payments yet.

## Local

Node.js 22 recommended. Run `npm install`, then `npm run dev`. Build with `npm run build`.

## Cloudflare Workers Builds

Connect the private GitHub repository, production branch main, project name seangames, root directory repository root, build command `npm run build`, deploy command `npx wrangler deploy`. Static assets are configured in wrangler.jsonc.

## Controls

WASD / arrows, pointer lock mouse look (click to resume, Esc to release), Shift to sprint, E to inspect, E/Esc to leave inspection. Drag fallback when pointer lock is unavailable. Touch direction buttons and drag on mobile. High graphics fixed. No desktop HUD; the first click activates pointer lock. Mobile keeps icon-only controls.

## Structure

- src/main.js: navigation, interaction, render loop
- src/room.js: fixed-size room, marble atlas and reflection, silk walls, exposed ceiling, proximity sliding doors and shadow setup
- src/surfaces.js: procedural marble mineral fields, silk albedo and micro-normal maps
- src/machines.js: replaceable machine factories
- src/style.css: overlays and mobile controls

Space dimensions 10 x 14 m; ceiling 3 m. Exterior landing is decorative, with a map boundary. Refined procedural cabinets, no final GLB assets. Static cabinet shadows are cached until physical gameplay is introduced. Supabase is intentionally deferred. Browser build/render testing is required before release.
