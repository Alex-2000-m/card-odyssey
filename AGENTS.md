# AGENTS.md — Card Odyssey / 牌旅

## Mission
Build a real, original, shareable browser deckbuilding roguelike in this repository. Read DESIGN.md before implementation. The user's non-negotiable priorities are simple mechanics, small initial deck, Boss reward packs, meaningful map exploration, distinctive regions and bosses, passive companions, D-roll economy and consistent detailed fantasy pixel art. Ship working software, not just a screenshot or a plan. Use Chinese for player-facing text and development summaries unless asked otherwise.

## Implementation
- Inspect existing files and git status before edits. Preserve unrelated work.
- React + TypeScript + Vite, static client only. Prefer modest dependencies. Use repository-relative asset imports and Vite base /card-odyssey/ for GitHub Pages.
- Separate pure deterministic domain logic (deck, hand evaluation, scoring, economy, encounters, reward packs, shop, companion fusion, state transitions) from UI. Use typed data definitions and a seeded PRNG whose state is persisted. Avoid hidden mutable state and duplicated scoring logic.
- Use unique card instance IDs, explicit battle/run state, safe action validation, versioned LocalStorage saves with recovery and migration, confirmation before overwriting a run. No credentials, telemetry, backend, accounts or real-money mechanics required.
- Build an end-to-end vertical slice first, then implement all five regions, shop and economy, reward/upgrade flow, art, and polish. Keep the game playable after each milestone. Do not introduce major new mechanics without a clear design reason.
- Show hand scoring preview, actual trigger breakdown, boss rules, resource counts, remaining actions, deck composition and reward contents. Ensure pointer, touch and keyboard accessibility, responsive layout, reduced-motion support. Every visible action must work.

## Art direction
DESIGN.md is authoritative. The user explicitly rejected low-detail placeholder pixel people and inconsistent portraits. Use a coherent set of high-detail retro fantasy pixel illustrations; same master style for companions, boss portraits, terrain, UI and icons. No emoji as finished character art, no unrelated anime UI, no random image-search hotlinks. Use original or appropriately licensed assets; document sources and licenses in assets/README.md. Store actual optimized assets in repository and verify rendering. If image generation or suitable assets are unavailable, report the limitation clearly and identify temporary placeholders; never claim that finished art is complete. Do not copy protected game assets. Maintain gameplay legibility over ornamental clutter.

## Tests and verification
Use a test framework (e.g. Vitest) for deterministic game logic. Cover every hand type (including A-low straight, duplicated card ranks), scoring card selection, additive/multiplicative ordering, retriggers, all boss restrictions, draw/discard recycling, shop odds and affordability, lock semantics, fusion at full capacity, sale refunds, interest, pack reroll costs, deck ID uniqueness, save recovery and run progression. Add smoke/end-to-end tests with a browser if available, including narrow viewport and reload. Simulate seeded runs and manually play to identify impossible encounters, softlocks and dominant economy strategies; tune numbers and record decisions. Do not claim tests were run if not executed.
Run dependency install, typecheck, tests, production build and preview as applicable. Fix failures before declaring completion.

## Deployment
Target repository Alex-2000-m/card-odyssey, expected public URL https://alex-2000-m.github.io/card-odyssey/ .
Create GitHub Actions Pages build/deploy workflow using official supported actions and appropriate minimal permissions. Trigger on main pushes and manual dispatch. Verify the build works under the repository subpath and all assets load. If Pages settings require owner intervention, state exactly which setting to enable (Settings > Pages > Source > GitHub Actions); do not change unrelated repository settings. Commit work coherently using the available git workflow; if the environment requires a PR rather than direct push, create/describe it appropriately. Do not force-push. Never claim the URL is live until verified.

## Definition of done
A player can open a public website without installation/login, start or resume a run, explore the map, fight each region boss, acquire three-card packs, recruit/reroll/fuse/sell companions, manage coins, modify deck, and reach win or loss. Art must meet the consistent detailed style requirement or be explicitly reported incomplete. Deliver actual build/test results, changed files, commit/PR references, verified live URL if available, and remaining blockers. Keep README updated with run/deploy instructions. All numerical balance in DESIGN.md is provisional; explain adjustments rather than silently changing core design.
