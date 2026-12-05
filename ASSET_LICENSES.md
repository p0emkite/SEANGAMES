# Asset policy

Prefer original assets or CC0 assets for publicly served GLB and PBR textures. CC BY is acceptable only with retained author, title, source URL, license URL and change notice where applicable. Avoid NC, ND, editorial-only and terms prohibiting standalone asset access for public browser delivery. Check third-party trademark and character rights separately. Do not assume a free download grants redistribution rights.

Before importing a third-party asset, record: asset name, creator, original URL, license/version, license evidence, download date, modifications, local paths and required attribution. Publish required credits alongside the game.

## Current assets

- public/models/key-cabinet.glb — original generated asset for SEANGAMES.
- public/environments/arcade.hdr — original generated environment for SEANGAMES.
- src/surfaces.js — original procedural textures.

## Candidate sources (not yet imported)

- https://polyhaven.com/license — CC0 models, textures and HDRIs.
- https://ambientcg.com/ — verify per-asset CC0 license.
- https://sketchfab.com/ — verify each individual asset's license and third-party rights.
- https://kenney.nl/support — CC0 game assets.

## Poly Haven surfaces (build-time imports, configured 2026-12-05)

- White Stucco — Amal Kumar, https://polyhaven.com/a/white_stucco, CC0 (https://polyhaven.com/license). Diffuse, normal GL and roughness maps; resized/packed for web. Local output public/textures/polyhaven/wall/.
- Floor Tiles 06 — Rob Tuytel, https://polyhaven.com/a/floor_tiles_06, CC0 (https://polyhaven.com/license). Diffuse is whitened and desaturated with local luminance compensation; normal GL retained, roughness packed and adjusted for satin polish. Local output public/textures/polyhaven/floor/.
- Original download endpoints are in tools/prepare-polyhaven.mjs. Actual download availability and generated files are reported in build logs and manifest.json. No external texture requests from players' browsers.

- public/audio/payment.mp3 — user-supplied Apple Pay sound-effect recording, first sound excerpt (0.78 s, mono, compressed); public redistribution permission not independently verified. Replace with licensed sound before public release if necessary.

- ambientCG Plastic004 and Metal027, CC0, https://ambientcg.com/view?id=Plastic004 and https://ambientcg.com/view?id=Metal027. Build downloads 1K JPG archives, neutralizes albedo for existing colors and packs roughness. Original maps not committed; fallback if unavailable.

- v0.5.7: Plastic004 and Metal027 retired from active build/runtime. Powder-coat micro-normal is generated locally; original cage colors restored.

- User-supplied down.mp3, up.mp3, play2.mp3 and sean-logo.webp. Public redistribution rights for the audio have not been independently verified.
