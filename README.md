# SEANGAMES · Arcade v0.5.2

3D arcade space prototype. Babylon.js + Vite, optional Havok initialization. Key cabinets use an original detailed parametric GLB; other machines are procedural placeholders; first key draw MVP with session-only rewards; no accounts or payments yet.

## Local

Node.js 22 recommended. Run `npm install`, then `npm run dev`. Build with `npm run build`.

## Cloudflare Workers Builds

Connect the private GitHub repository, production branch main, project name seangames, root directory repository root, build command `npm run build`, deploy command `npx wrangler deploy`. Static assets are configured in wrangler.jsonc.

## Controls

WASD / arrows, pointer lock mouse look (click to resume, Esc to release), Shift to sprint, E to inspect, E/Esc to leave inspection. Drag fallback when pointer lock is unavailable. Floating analog joystick on the left and independent right-side drag on mobile. Desktop high graphics fixed; mobile automatically uses a compatibility renderer. No desktop HUD except a small top-right version indicator sourced from package.json; the first click activates pointer lock. Mobile keeps icon-only controls.

## Structure

- src/main.js: navigation, interaction, render loop
- src/room.js: fixed-size room, marble atlas and reflection, silk walls, exposed ceiling, proximity sliding doors and shadow setup
- src/surfaces.js: procedural marble mineral fields, silk albedo and micro-normal maps
- src/graphics.js: PBR materials, local HDR IBL, GLB cabinet loading with procedural fallback
- public/models/key-cabinet.glb: original cabinet asset (meters, front -Z)
- public/environments/arcade.hdr: original synthetic studio/arcade lighting
- tools/generate-assets.mjs: reproducible binary asset generator (npm run assets:generate)
- src/machines.js: replaceable machine factories
- src/style.css: overlays and mobile controls

Space dimensions 10 x 14 m; ceiling 3 m. Exterior landing is decorative, with a map boundary. First original GLB cabinet asset, not a scanned or hand-sculpted production model. Numbered cages, collision and gameplay modules are separate. Static cabinet shadows are cached until physical gameplay is introduced. Supabase is intentionally deferred. Browser build/render testing is required before release.

## Poly Haven materials

`npm run build` runs `npm run assets:polyhaven` first. Downloads the two selected CC0 sources at 4K, prepares 4K WebP albedo and 2K normal/roughness maps, and serves them locally. Floor albedo is whitened while retaining fine source detail. Generated maps are ignored by Git; a missing download keeps procedural fallback. For local development run `npm run assets:polyhaven` before `npm run dev`. Inspect `<html data-polyhaven-wall=... data-polyhaven-floor=...>` in DevTools to distinguish loaded from fallback. See ASSET_LICENSES.md.

## Mobile blank-screen hotfix

Mobile renders procedural geometry with StandardMaterial first, no HDR, shadow map, GLB or Havok startup allocation. Static prize meshes are batched by material. The selected Poly Haven diffuse maps are prepared at 2K for sequential mobile upload after the first frames; desktop PBR assets remain unchanged. Mobile temporarily uses the original cabinet geometry, scalar gloss and no normal/ORM maps. DevTools `data-render-state`, `data-renderer`, and Poly Haven status help diagnose startup; context loss/render errors show a small recovery message. Device testing is required.

## v0.4.4 mobile context-loss recovery

Mobile uses WebGL 1, no MSAA, a smaller backbuffer, shared box geometry, reduced prize geometry, cached small labels, fewer lights and batched static meshes. Selected Poly Haven mobile diffuse maps are 1K, uploaded sequentially after 30 frames. On context loss, restoration is attempted for 1.8 seconds; if unavailable the page switches once to `?compat=1`, which skips external surface uploads and uses plain fallback surfaces and a smaller backbuffer. No automatic reload loop. Desktop PBR remains unchanged. Actual iOS testing is still needed.

## Key draw MVP v0.5.0

Two key cabinets each contain six uniquely numbered cages matching the twelve lockers. Approach a machine and press E or tap the inspect icon. WASD/arrows or the floating joystick aim the claw; Space or the draw button starts the cycle. Centered contact captures a cage, edge contact slips, and misses return empty. Approach lockers and select an owned number to open it and claim a prize. Inventory is session-only; no paid currency. The simulation is kinematic and deterministic, not a Havok rigid-body/mesh-contact implementation. Mobile WebGL1 compatibility remains in place. `npm test` covers capture, slip, miss, movement bounds and cycle completion; build runs tests before asset preparation. Device testing is required.

## v0.5.1 key cabinet wall

The two key cabinets remain at the rear of the room, with a contiguous locker facade: six identical 0.54 x 0.29 m small lockers on each outer side, numbered top to bottom (01–06 left; 07–12 right), and two 0.94 x 0.40 m wide display lockers above the cabinets. The top lockers are display-only for now. Each side's interaction panel lists only its six real compartments. Other machines, room dimensions, mobile compatibility renderer and game logic remain unchanged. Interaction prioritizes nearby front-facing objects in the direction of view.

## v0.5.2 compact integrated key wall

The original two full-size cabinets are replaced by a single 0.93 m-wide central cabinet with a shared payment pedestal (0.795 m tall) and two scaled mini claw modules (0.465 m wide each). Two banks of 4 columns by 6 rows of identical 0.29 m square lockers flank the center. Each machine has one overhead locker equal to its width. All 50 lockers are active: left 01–24 plus upper 25; right 26–49 plus upper 50. Each mini claw holds 25 uniquely numbered smaller cages; common lattice mesh, door frame geometry and a number atlas reduce asset overhead. Top prizes can be claimed via the corresponding bank's panel. Payment hardware is decorative and no actual payment processing is introduced. The old full-size GLB is not used for the compact cabinets; desktop PBR and mobile compatibility remain. Grab mechanics are still kinematic. Cabinet and locker upper edges align at 1.88 m. Device testing required.

## v0.5.3 key machine rework

Two compact modules, fifty lockers retained. All six cage faces have 2×2 openings and a visibly attached silver key. Cannon-es 0.20 provides active-cabinet rigid-body collision, gravity, rotation, stacking, compound lattice colliders and limited-force hook constraints. Keys are attached compound shapes, not independent hinged rigid bodies; capture uses a tip-to-bar proximity approximation and actual chute entry for awards. Payment is simulated (no money, no network payment): 1/3/6/12 plays for 1000/3000/5000/10000 KRW, remaining credits retained per cabinet in the session. E opens the terminal, then selection plays the supplied audio excerpt and starts isolated cabinet orbit camera; drag to orbit, wheel zoom; mobile left joystick/right drag. Public deployment requires appropriate rights to the supplied sound. Actual browser/device QA required.

## v0.5.4

Payment camera fits narrow mobile screens; nearby machines display a contextual E/payment prompt. Physics tests check credit accounting, compound bodies, actual chute awards and tray settling. Tests are part of the Cloudflare build; browser QA is still required.

## v0.5.5
Camera-relative requested side control convention, overhead view and faded lid, landing target, uniform cabinet scale with world-equivalent 9.81 m/s² gravity, fixed 120 Hz physics, bounded contact energy and recovery, ambientCG build-time surface maps, glass/acrylic material tuning and end-of-credit choice. Audio controller expects public/audio/down.mp3, up.mp3 and play2.mp3; source files must be placed in repository if missing. No actual payment. Browser/device validation required.

## v0.5.7
Restored pastel cabinet and yellow/pink cage colors; original subtle powder-coat micro-normal (desktop) and satin scalar finish (mobile), with separate uncoated claw/key metal. AmbientCG is no longer downloaded or applied. Side controls follow the camera basis; overhead fades lid, gantry, cable and claw. Enlarged white numbered eraser, shared visual/collision dimensions. Cannon-es: estimated 10–14.8 g loaded cages, softer contacts, stronger settling, single local-contact grip with bounded spring force and overload release, smooth gantry motion, delayed unclamped release and enclosed chute. A numerical escape restores the last valid pose. Not calibrated against real hardware; device validation required.

## v0.5.8
Articulated finger contact samples, shared visual finger angles, hook acquisition throughout closing, single-finger undercut and multi-finger support, gravity-compensated force-limited grasp. Cage-to-cage collisions use compact box proxies plus external key shapes to reduce rail contact jitter; lattice geometry remains used for hook detection. This is a hybrid approximation, not a calibrated rigid-body mechanical replica. User audio files and illuminated wall logo installed. Actual playback and device simulation still require QA.

## v0.5.9
Raised wall lettering from the original alpha mask, upright source-space mapping, 32 mm depth, separate face and edge meshes; removed rectangular halo. Separate narrowphase masks for cage bulk stability and actual finger-lattice/eraser collisions. Local-contact undercut or opposed-contact capture, compliant bounded point constraints, continuous anchor motion through transfer, slower lift and idle island sleep. No distance-only prize awards. Design references: Birglen & Gosselin (2006), Grasp-state plane analysis of two-phalanx underactuated fingers; Roa & Suárez (2015), Grasp quality measures: review and performance, doi:10.1007/s10514-014-9402-3; Macklin et al. (2019), Small steps in physics simulation, doi:10.1145/3309486.3340247. These inform the hybrid simulation, not an experimentally validated crane model. Browser and real-hardware validation outstanding.

## v0.6.0
Contour-based extruded logo with smoothed alpha-mask boundaries, triangulated faces and continuous side normals; no backing plane. Three-finger closure evaluates independent lattice/eraser contacts through the angular range and decides only after closure. Fixed actuator budget and Coulomb friction approximation; all three supports can participate, a single hook requires an undercut. Grip constraints and kinematic finger contacts are separated for the held cage; key geometry retained in finger-only layer, one bulk proxy handles floor/cage contact. Supported stable poses sleep individually. References: Birglen & Gosselin (2006), Grasp-state plane analysis of two-phalanx underactuated fingers; Roa & Suárez (2015), doi:10.1007/s10514-014-9402-3; Macklin et al. (2019), doi:10.1145/3309486.3340247. Standalone geometry sweep: 600 poses, 492 triple-contact candidates, 108 double, 24/24 centered triple; not a full Cannon-es or hardware validation. Run npm run test:grasp-dynamic for the centered dynamic diagnostic. Estimated coefficients require calibration.

## v0.6.1
Expensive angular contact scans at 30 Hz with 120 Hz force/physics updates, final scan at grasp completion. Corrected hole-edge normals. Automated deterministic 600-pose geometry sweep added. Dynamic engine diagnostic remains separate from build gating; not yet executed.

## v0.6.2 release management
Production builds publish version.json (package version + Git build ID). Visible clients poll every 15 seconds and on tab focus/visibility; only store exploration shows the update action. Applying is explicit and resets session-only credits/keys; no reload during payment, play, or locker inspection. Cloudflare static asset _headers disable caching for HTML/version/texture manifest and enable one-year immutable caching for content-hashed Vite files and prepared textures. Normal builds stage repository/local prepared maps first, then optional build cache, then processed maps from the existing deployment. If unavailable, procedural surfaces remain. Run npm run assets:polyhaven explicitly to regenerate and commit public/textures/polyhaven/{wall,floor,manifest.json}. No raw Poly Haven download or processing during npm run build. Existing Cloudflare build/deploy commands unchanged. Enable Cloudflare Build cache for cross-build cache reuse.

## v0.6.3
Corrected initial cage positions near the chute guard, which caused idle pile regression failure. Existing physics/grasp/view/geometry test assertions retained; 19 passed using Cannon-es v0.20.0 and the repository's actual source in an isolated JS runtime. The update policy checks and URL-state test also passed separately. Full Vite build and Cloudflare deployment not locally verified. The version monitor checks immediately on returning from a machine. Prepared Poly Haven maps are reused from the prior deployment/cache if not yet in Git; a cold cache may still require processed-file retrieval.

## v0.6.4
Reference: user-provided 679.8-second real arcade key-claw video (sampled frames, e.g. 93–96 s, 219–222 s, 282–285 s). Aperture crossing excludes rails; inner rail hook and key bow checks, support triangle, bounded contact pushes instead of infinite-mass finger impulses, compliant force-limited anchors, gradual release. Actual Cannon-es 0.20.0 isolated dynamic nine-pose sweep: [{"dx":0,"yaw":0,"hooks":1,"counts":[0,0,0,1],"peak":0.6114826645690894,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":0,"yaw":0.35,"hooks":1,"counts":[0,0,0,1],"peak":0.6120731145305404,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":0,"yaw":0.7,"hooks":1,"counts":[0,0,0,1],"peak":0.6124263462929768,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":0.012,"yaw":0,"hooks":1,"counts":[0,0,0,1],"peak":0.6120760265655079,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":0.012,"yaw":0.35,"hooks":1,"counts":[0,0,0,1],"peak":0.6117084807555755,"won":1,"hole":1,"key":0,"friction":2,"recoveries":0},{"dx":0.012,"yaw":0.7,"hooks":1,"counts":[0,0,0,1],"peak":0.6126307476769824,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":-0.012,"yaw":0,"hooks":1,"counts":[0,0,0,1],"peak":0.6115653646481436,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0},{"dx":-0.012,"yaw":0.35,"hooks":1,"counts":[0,0,0,1],"peak":0.6111374658679997,"won":1,"hole":1,"key":0,"friction":2,"recoveries":0},{"dx":-0.012,"yaw":0.7,"hooks":1,"counts":[0,0,0,1],"peak":0.6117504371718809,"won":1,"hole":0,"key":0,"friction":3,"recoveries":0}]; existing regressions 19/19 passed. Hybrid approximation: cage-to-cage solid proxy remains, one directly retained cage per attempt; no independent key hinge or experimentally measured force. Browser QA outstanding.

## v0.6.5
Adjusted descent clearance after executing 36 Cannon-es complete draws at four depths (9 poses each). Selected local top offset 0.05; observed 9/9 inserted-hook lifts in this isolated sweep. Full 25-cage idle test (10 s settling + 3 s observation): max local drift 0.046618249769218516, recoveries 0. Existing and new physics/geometry tests 22/22 passed in isolated JS runtime. Real browser and hardware calibration pending.

## v0.6.6
Supported resting bodies temporarily become static at their measured pose; dynamic mass is restored by claw approach/contact or moving neighbors. 25-cage idle observation: {"settled":true,"maxDrift":0,"recoveries":0,"detail":[{"n":1,"drift":0,"y":0.74389753995252,"sleep":2,"quiet":0.4000000000000004,"v":0,"w":0},{"n":2,"drift":0,"y":0.7439547733700955,"sleep":2,"quiet":0.4000000000000004,"v":0,"w":0},{"n":3,"drift":0,"y":0.743926966708281,"sleep":2,"quiet":0.4000000000000004,"v":0,"w":0},{"n":4,"drift":0,"y":0.7439602319558287,"sleep":2,"quiet":0.4000000000000004,"v":0,"w":0},{"n":5,"drift":0,"y":0.7437203779895415,"sleep":2,"quiet":0.4000000000000004,"v":0,"w":0}]}; physics/geometry regressions 22/22. This is a game-oriented resting-contact approximation; full mechanical interlocking and real hardware calibration remain pending.

## v0.6.7
Resting supports tracked; an upper cage wakes if its supporting cage moves or disappears, including when a prize is lifted out. Grasp weight uses original mass even during rest stabilization. Full pile idle and four aimed draws in actual Cannon-es isolated runtime: {"idle":{"settled":true,"drift":0,"recoveries":0},"draws":[{"n":23,"won":[23],"hooks":1,"peak":0.5361359564061092,"recoveries":0,"hole":1},{"n":10,"won":[23,10],"hooks":2,"peak":0.5998081264926842,"recoveries":0,"hole":2},{"n":15,"won":[23,10,15],"hooks":3,"peak":0.5999965776355857,"recoveries":0,"hole":3},{"n":20,"won":[23,10,15,20],"hooks":4,"peak":0.5999965776355857,"recoveries":0,"hole":5}]}. Added full-pile idle regression. Browser deployment and visual QA remain outstanding.

## v0.6.8
Preserve v0.6.7 settling and aperture hooks. Distinct fingers can retain different cages concurrently under one actuator force budget, with independent overload and release. Full key articulation and exact lattice interlock remain separate work.

## v0.6.9
Keys on retained cages become separate ball-jointed rigid bodies with conserved mass and open bow contacts. Nearby lifted cages switch to detailed lattice contact; settled cage piles retain stable bulk proxy contact. Hybrid local detail model, not all-pair full lattice simulation. Unverified until dynamic regressions run.

## v0.6.10
Resting cages wake only on actual claw contact, support removal or incoming neighbor motion rather than post-solve rebound. Rest lock uses a sustained pose envelope and grounded supports, including during other claw operations. Disable articulation joint while both bodies are frozen. Softened zero-restitution tray contacts, 32 solver iterations. Isolated Cannon-es repeated draw diagnostic: {"init":{"max":0,"rot":4.2146848510894035e-8,"key":0,"settled":true,"frozen":25,"active":25,"recoveries":0},"draws":[{"n":23,"won":[23],"after":{"max":0,"rot":4.2146848510894035e-8,"key":0,"settled":true,"frozen":24,"active":24,"recoveries":0}},{"n":10,"won":[23,10],"after":{"max":0,"rot":4.2146848510894035e-8,"key":0,"settled":true,"frozen":23,"active":23,"recoveries":0}},{"n":15,"won":[23,10,15],"after":{"max":0,"rot":4.2146848510894035e-8,"key":0,"settled":true,"frozen":22,"active":22,"recoveries":0}},{"n":20,"won":[23,10,15,20],"after":{"max":0,"rot":4.2146848510894035e-8,"key":0,"settled":true,"frozen":21,"active":21,"recoveries":0}}]}. Not yet full browser validation.

Repeated mixed aim diagnostic: six draws, three prizes, all six subsequent two-second observations had zero position drift and no recoveries. Added regression asserting <1 mm local position movement, <~1.15 degree angular change, and actual success/miss mixture. Existing 25 physics/geometry regressions passed in isolated Cannon-es runtime before this test was added.

## v0.6.11 candidate
Pre-settle both cabinets before visual creation. Separate deck/acrylic/steel contact materials, speed-dependent breakaway friction, bounded lighter pushes and engagement-dependent single-hook load/slip. Coefficients are estimates; see https://doi.org/10.1038/s41598-026-39896-4 and https://www.mdpi.com/2073-4360/15/24/4696 for material-pair and startup friction principles. Dynamic diagnostic: {"ticks":511,"ms":14707,"initialDrift":0,"draws":[{"win":0,"slip":0,"peak":0,"drift":0,"settled":true,"recoveries":0},{"win":0,"slip":0,"peak":0,"drift":0,"settled":true,"recoveries":0},{"win":0,"slip":0,"peak":0,"drift":0,"settled":true,"recoveries":0},{"win":1,"slip":0,"peak":0.6008114910427836,"drift":0,"settled":true,"recoveries":0},{"win":0,"slip":0,"peak":0,"drift":0,"settled":true,"recoveries":0},{"win":1,"slip":0,"peak":0.5996945909446382,"drift":0,"settled":true,"recoveries":0}]}.

Contact-patch friction distributed across actual tray contact points with the total nominal force budget preserved. Offline supported pose computed in 184 steps and stored; first frame starts from the settled state without runtime warmup. Mixed draw diagnostics: [{"win":1,"drift":0,"settled":true,"recoveries":0},{"win":0,"drift":0,"settled":true,"recoveries":0},{"win":0,"drift":0,"settled":true,"recoveries":0},{"win":1,"drift":0,"settled":true,"recoveries":0},{"win":0,"drift":0,"settled":true,"recoveries":0},{"win":1,"drift":0,"settled":true,"recoveries":0}].

### v0.6.11 validation
26 existing physics/geometry regressions and 3 new startup, contact-patch and engagement checks passed with the actual Cannon-es 0.20.0 distribution in an isolated JS runtime. Four controlled slide+spin cases (initial local linear speeds .2/.4/.6/1, yaw speed 5 rad/s): previous maximum travel 32.61/36.47/40.45/46.93 mm in scaled scene, new 2.45/1.66/2.47/4.97 mm. Initial pose uses 184 simulated 120 Hz steps offline, all 25 cages supported, no initial visual drift or recoveries. Six mixed draws: three prizes, all subsequently stationary. Physical coefficients are calibration estimates, not measurements of the user's machine. Browser build/deployment unverified.

## v0.6.12
Rigid claw clevis and pivot, no intersecting fixed diagonal linkage; angles clamped to physical travel in shared geometry and renderer. Play camera locked to prior maximum wheel zoom, orbit and top view retained. Carpet016 (ambientCG CC0, https://ambientcg.com/view?id=Carpet016) only on the key prize deck, not the arcade marble or prize chute. Cached prepared color, normal and roughness maps from official 1K archive; procedural fabric fallback if unavailable. Estimated plastic/textile kinetic friction .68, near-rest .884, steel/textile .55, zero restitution, softer contact patch. These are calibration estimates, not measured Carpet016 coefficients. See https://www.mdpi.com/2073-4360/15/14/3006 on carpet pile deformation and energy losses.

Validation: all 29 previous physics/geometry regressions passed in isolated Cannon-es runtime; rigid segment-length and former maximum zoom radius checked separately at 5 aspect ratios. Browser rendering and original texture fetch on Cloudflare are not yet verified.

## v0.7.0
Local operator tuning (Shift+A in exploration or ?admin=1 launcher); per-machine browser storage, bounded physical force, angular travel, descent depth/speed, lift speed, transfer/release timing/height, and friction. No server authentication/global admin persistence yet. Pink translucent heart key with steel blade and small attachment eyelet; existing stable proxy retained except aperture detection. Matching locker interaction, insert/turn/door animation and actual 3D reward presentation with generated chimes. Session-only inventory, no real payments. Browser QA required.

Added separate release X/Z offsets, shared head aperture/physical joint coordinates, outward locker door rotation, rotating key along its blade axis, and exploration key inventory indicator. The key head physical representation is still a simplified rim plus blade rather than the entire sculpted shell. Operator settings are local tuning, not a secure production admin role. New regression tests cover settings, physical force and one-time locker redemption.

Final validation: 35 physics, geometry, operator and locker state tests passed with Cannon-es 0.20.0 in an isolated JavaScript runtime. Three existing update-policy checks passed separately; the fourth URL-state check could not run in that runtime (URL global absent); unchanged from prior version. Syntax checks completed on modified modules, but no actual Babylon browser render or Cloudflare build was executed in this environment. Operator launch and Shift+A only in local Vite dev or ?admin=1; not authentication. Release height limited upward to 2 cm to avoid gantry interference. No persistent global operator state or reward account yet.

## v0.7.1
Reward framing uses a model bounding sphere and aspect ratio (max 34% of shorter viewport); no locker panel behind reward. Exact front-plane ray target for all individual lockers including upper cells; key ownership checked after selecting nearest actual target. Central E prompt and crosshair; Ctrl toggles crouch (0.92 m vs 1.62 m eye height), mobile crouch button, slower walking. Operator forces now permit zero, closing force limits retained force as well as contact pushes; zero travel force releases prior to transfer. Defaults preserved. Local settings only; no chance-based award guarantee. Tests pending on candidate.

Cannon-es 0.20.0 GSSolver directly clamps impulse lambda to equation min/max; `.multiplier` is lambda/dt. Calibrated claw force factor 4 with 1/120 s impulse conversion (not a measured physical motor force); close/lift/travel gains remain independently adjustable. Same six prepared-cabinet draws: default 3 prizes, legacy minimum 0 prizes, half-strength 1 prize, no recoveries. All-zero controls yielded 0 prizes and no grasp in an earlier diagnostic. No fixed win probabilities; outcomes still require physical chute entry.

## v0.7.2
Three operator controls: 6×5 drop grid (front-left chute excluded), grip strength 0–100% (70% previous default, 100% retains valid catches until selected drop zone or chute), and fixed guarantee every Nth paid-simulation attempt, default 10, 0 disables. Guarantee steers toward nearest remaining cage and assists attachment, ignores drop zones and force, with one-time award fallback if the target fails to enter the chute. Ordinary draws remain contact-based. Grid refers to release location, not exact landing. Per-cabinet session attempt counter, browser-local v2 settings reset old complicated tuning. No real payments or persistent account. Candidate awaiting regressions.

Additional v0.7.2: used key, ring and numbered cage retained on open locker door. Shorten key cabinet by .36 local units (15.12 cm scene scale), preserve cage and claw size; increase overhead locker height without changing bank height. Eliminate left strip of chute deck; rear acrylic extends to side glass, and chute floor, wall and award bounds cover expanded opening. White recolored Carpet016 albedo retains fiber contrast, original normal/roughness and unchanged friction. Browser visual validation pending.

Final combined validation: 41 prior physics/interaction tests and 5 new operator/geometry tests passed using isolated Cannon-es runtime. 30 matched draw diagnostic: default 2/6, 100% 3/6, 0% 0/6, full strength with all drop zones 0/6, zero strength with guarantee every 2 turns 0/1/0/1/0/1. No recovery events; guarantee fallback unused in these trials. Actual Babylon rendering, retained key mesh appearance, and production build/deploy remain unverified. Guarantee uses an explicit assisted game rule rather than natural physical odds.

## v0.7.3
Real opening through pink cabinet base, dark shaft lining and recessed floor. Drop-zone relaxation runs concurrently with normal transfer; slight gradual opening, reduced constraint force, no stop. Secure aperture engagement (depth, rail support, unique fingers and sustained lift stability) bypasses zone relaxation, including single-finger catches. Mixed catches relax only weakly retained fingers. Thresholds are gameplay calibration, not measured claw geometry. Existing guarantee turns still override zones.

Validation: five prior simplified operator/cabinet tests plus four new zone-relaxation tests passed in isolated Cannon-es runtime. Mixed retention uses synthetic protected contact state; full browser rendering and real-world grip thresholds are not verified. No complete test suite or production build was run in this session.

## v0.7.4
Inset opaque dark chute lining, eliminating coplanar pink shell faces and redundant bottom mesh. Secure insertion now demands 14/9/7 mm model-space penetration for 1/2/3 fingers, <=2 mm contact distance, 240 ms sustained stability and live aperture revalidation; immunity revoked if no longer secure. Drop zone activates on first entry, without a dwell that skipped short cells, and releases earlier during continuous opening. Existing force and pity configuration preserved. Thresholds are calibrated model units, not measured hardware dimensions.

## v0.7.5
Locker prize GLB integration: place the user-provided `SEAN_GAMES_shisa_plush_v2(1).glb` at `public/models/shisa-plush.glb` (SHA-256 `72fdf37bd6da107cd57033c260dfc3ab02a12964ff66362a870063d9f7514e6e`). Loads once and clones for all 50 locker cells, retaining independent reward visibility and shared geometry/materials. Fit uses actual model bounds, shelf clearance and a centered rotation pivot. The user-provided binary is not included in this code commit; missing asset falls back to original prizes. Other crane machines and kuji remain unchanged. Browser validation pending.

## v0.7.6
Claw rests above chute initially and after every draw. Removed perfect-grip immunity, maintaining physical contact selection and smooth zone release; pity unchanged. Operator entry enabled for every visitor during development; no authentication. Numbered locker prize editor opens automatically when viewing a locker and opening admin, or via tab. Upload self-contained GLB up to 20 MB; local IndexedDB persistence and immediate mesh swap after successful validation and save. Existing prize retained on load/save failure; opened lockers cannot be edited until a new session. Local changes are not global deployments. Browser visual and storage tests pending.

Validation: 31 selected engine, zone, geometry, GLB validation and fitting tests passed in the isolated runtime with Cannon-es 0.20.0. Admin panel available from exploration and idle crane play, blocked during an active draw or reward/payment sequence. Full production build and real-browser import/IndexedDB rendering not yet verified.
