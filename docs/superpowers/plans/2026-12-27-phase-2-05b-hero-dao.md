# Phase 2 · Kế hoạch 5b: hero và section đảo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home page opens on the approved round-5 hero (the owner's rider photo, price card, ring chat button) and, right below it, the cloud-island section where each bike stands on its own island as a cut-out living photo.

**Architecture:** Three new photo kinds (two shop hero images, one island image per model) reuse the existing photo pipeline (A2 upload queue → `POST /photos` → public bucket → `/photos/...` on A1), with a "newest wins" rule and owner removal. A nullable `islandLandmark` enum on `BikeModel` names each island. A1 renders a new `HomeHero` and a client `IslandSection`; the living photo gets a cut-out mode (mask in both colour modes, transparent canvas) and a white-card fallback when the map is missing.

**Tech Stack:** NestJS 11, Prisma 7, Postgres 17, zod (`packages/contracts`), Vite + React 19 (A2), Next 16 + next-intl (A1), `packages/living-photo` (WebGL), Vitest, Jest e2e, Playwright, Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-12-26-trang-chu-song-design.md` — §5.4 rows 1 and 2–3, §5.7.1, §5.8 (hand-off), §3, §5.5. UI source: canvas `https://claude.ai/artifact/AA9YfWziaAqvYsDiUmRJB1`, version `1798291592-53e0`, page "Vòng 5 · Hero người lái + section đảo" (boards "Hero · ban ngày/chế độ tối", "Section đảo · ban ngày/chế độ tối").

## Global Constraints

- Six site languages (vi, en, ko, zh, ja, fr) from day one; ko, zh, ja, fr are drafts as before. No hard-coded user-facing string, date, number or money format; the api returns stable `code`s that the UI translates. A2 copy lives in `apps/admin/src/i18n/messages/vi.json` (coverage test enforced).
- TypeScript strict, no `any`, no `eslint-disable`, no warnings. No barrel files (`index.ts`) anywhere.
- JSX, logic and style in separate files: `thing.tsx`, `use-thing.ts`, `thing.module.css`. Plain CSS Modules with tokens only: every colour, size, duration is a token (`styles/css-values.test.ts`).
- Public repo: never commit secrets, `.env`, real personal data, brand photos, AI images. The hero photo (real faces) and the island images (AI) are uploaded by the owner through A2 into S3 only; e2e uses synthetic images drawn in the test.
- Spec §3: Lighthouse §4.1 limits stay for every page; LCP and CLS never relax. No three.js or GSAP. Reduced motion, Save-Data, no WebGL or a weak device: still content, nothing hidden.
- Spec §5.7.1: at most **one** WebGL canvas per page. The hero has no living photo; on the home page the living photo lives in the island section.
- Spec §5.8: hero image is decorative (`alt=""`); hero has a wide source for desktop and a tall source for phone; without a hero image the hero uses the hero model's photo as today. Island without image → CSS sky with clouds. Bike without a depth map on an island → a white-bordered photo card. Landmark names are a fixed list translated in code.
- Anti-slop (spec §5.4, user feedback 26/12): no line-icon sets, no card grids, no small-caps eyebrow above headings.
- Conventional Commits; every task ends green on lint, typecheck, test and build of the packages it touched.

## Review Focus

1. Owner uploads only the wide hero (no tall one) → on a phone the hero shows the wide image cropped to the tall frame, with reserved space (CLS 0) — never an empty or stretched hero. Test in Task 4.
2. A model without an island image, or whose photo has no depth map, or a visitor with Save-Data → sky-and-clouds stage and/or the white photo card; never a bike on a white rectangle over the island. Tests in Tasks 3 and 5.
3. Owner removes the hero image in A2 → the public site stops serving it at once and the hero falls back to the model photo. Tests in Tasks 1 and 4.
4. Visitor clicks "next" several times quickly → exactly one canvas on the page and the last chosen bike is the one shown; earlier mounts are destroyed. Test in Task 5.
5. On the home page the chat dock is hidden while the hero is on screen and comes back after it; with no `IntersectionObserver` the dock is always shown, never hidden for good. Test in Task 4.

---

## File structure

| Area         | Files                                                                                                                                                                                                                                                                                                                                                                                    | Responsibility                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Contracts    | `packages/contracts/src/photos.ts`, `src/fleet.ts`, `src/public-site.ts` (+ tests)                                                                                                                                                                                                                                                                                                       | new kinds, `islandLandmarkSchema`, `PublicImage`, `homeHero`, `island`           |
| API          | `apps/api/prisma/schema.prisma`, `prisma/migrations/20261227000000_home_hero_and_islands/`, `src/modules/photos/photos.rules.ts`, `photos.service.ts`, `src/modules/fleet/fleet.rules.ts`, `src/modules/public-site/public-site.service.ts`                                                                                                                                              | storage, single-photo rule, hide rule, depth only on model photos, public fields |
| A2           | `components/ui/photo-button/*`, `lib/photos/compress-photo.ts`, `features/settings/components/home-settings-page/*`, `features/settings/model/use-home-hero.ts`, `features/fleet/components/bike-model-island/*`, `features/fleet/model/use-bike-model-island.ts`, `bike-model-form.tsx`, `use-bike-model-photos.ts`, `app/app-routes.tsx`, `settings-page.tsx`, `i18n/messages/vi.json` | uploads, previews, removal, landmark select                                      |
| living-photo | `packages/living-photo/src/renderer.ts`, `mount.ts`                                                                                                                                                                                                                                                                                                                                      | `cutout` option: backdrop always 0                                               |
| A1           | `components/bikes/living-photo/*`                                                                                                                                                                                                                                                                                                                                                        | `cutout` prop, card fallback                                                     |
| A1           | `features/site/components/home-hero/*`, `features/site/components/ring-chat-button/*`, `features/chat/components/chat-dock/*`, `features/site/components/island-section/*`, `features/site/components/home-page/*`, `lib/bikes/shop-availability.ts`, `styles/tokens.css`, `messages/*.json`                                                                                             | hero, ring button, dock flag, islands                                            |
| e2e/docs     | `apps/web/e2e/support/seed.ts`, `apps/web/e2e/home-hero.spec.ts`, `apps/web/e2e/island-section.spec.ts`, `apps/web/e2e/living-photo.spec.ts`, `apps/admin/e2e/home-images.spec.ts`, `docs/phases/phase-2/F2.11-hero-va-dao.md`, `docs/phases/phase-2/README.md`                                                                                                                          | proof and docs                                                                   |

---

### Task 1: Contracts, database and API for hero and island images

**Files:**

- Modify: `packages/contracts/src/photos.ts`, `packages/contracts/src/fleet.ts`, `packages/contracts/src/public-site.ts` (+ their `*.test.ts`)
- Modify: `apps/api/prisma/schema.prisma`; Create: `apps/api/prisma/migrations/20261227000000_home_hero_and_islands/migration.sql`
- Modify: `apps/api/src/modules/photos/photos.rules.ts`, `photos.service.ts`, `apps/api/src/modules/fleet/fleet.rules.ts`, `apps/api/src/modules/public-site/public-site.service.ts`
- Test: `photos.rules.spec.ts`, `apps/api/test/photos.e2e-spec.ts`, `apps/api/test/public-site.e2e-spec.ts`, `apps/api/test/fleet.e2e-spec.ts`

**Interfaces:**

- Produces (contracts):
  - `PHOTO_KINDS` gains `'HOME_HERO_WIDE' | 'HOME_HERO_TALL' | 'BIKE_ISLAND'`; `PHOTO_KINDS_BY_OWNER.SHOP` gains the two hero kinds, `PHOTO_KINDS_BY_OWNER.BIKE_MODEL` gains `BIKE_ISLAND`.
  - `export const SINGLE_PHOTO_KINDS = ['WECHAT_QR', 'HOME_HERO_WIDE', 'HOME_HERO_TALL', 'BIKE_ISLAND'] as const` — one live photo per owner and kind; a new upload hides the older ones.
  - `export const ISLAND_LANDMARKS = ['DRAGON_BRIDGE', 'MY_KHE_BEACH', 'HAI_VAN_PASS', 'SON_TRA_PENINSULA', 'MARBLE_MOUNTAINS', 'HOI_AN_OLD_TOWN'] as const`, `islandLandmarkSchema`, `type IslandLandmark`.
  - `bikeModelShape.islandLandmark: islandLandmarkSchema.nullable()` (required key, like the other fields).
  - `publicImageSchema = z.object({ url: z.url(), width: z.number().int().nullable(), height: z.number().int().nullable() })`, `type PublicImage`.
  - `publicSiteSchema.homeHero: z.object({ wide: publicImageSchema.nullable(), tall: publicImageSchema.nullable() })`.
  - public bike model (list and detail): `island: publicImageSchema.nullable()`, `islandLandmark: islandLandmarkSchema.nullable()`; `photos` lists only kind `BIKE_MODEL`.
- Produces (api): hero and island photos are hideable by whoever may manage public content (`canManagePublic`); `PUT /photos/:id/depth` refuses any kind but `BIKE_MODEL` with the existing `DEPTH_MAP_MODEL_ONLY`.

- [ ] **Step 1: Write the failing contract tests** in `packages/contracts/src/photos.test.ts`, `fleet.test.ts`, `public-site.test.ts`:
  - `accepts HOME_HERO_WIDE and HOME_HERO_TALL for SHOP and BIKE_ISLAND for BIKE_MODEL`; `refuses BIKE_ISLAND for SHOP` (`photoKindNotAllowed`).
  - `SINGLE_PHOTO_KINDS lists WECHAT_QR, HOME_HERO_WIDE, HOME_HERO_TALL, BIKE_ISLAND`.
  - `bike model needs islandLandmark: null or one of ISLAND_LANDMARKS`; `refuses an unknown landmark`.
  - `public site parses homeHero with wide and tall null`; `public model parses island null and islandLandmark null`.
- [ ] **Step 2: Run** `pnpm --filter @motorent/contracts test` — expected FAIL on the new cases.
- [ ] **Step 3: Implement the contract changes** listed under Interfaces; rebuild `pnpm --filter @motorent/contracts build` so the apps read the new `dist`.
- [ ] **Step 4: Write the failing api tests:**
  - `photos.rules.spec.ts`: `isHideablePhoto({ ownerType: 'SHOP', kind: 'HOME_HERO_WIDE' })` is true; `{ ownerType: 'SHOP', kind: 'WECHAT_QR' }` is false; `{ ownerType: 'BIKE_MODEL', kind: 'BIKE_ISLAND' }` is true; `isSinglePhotoKind('BIKE_ISLAND')` is true, `'BIKE_MODEL'` false.
  - `photos.e2e-spec.ts` (copy the "takes one WeChat QR…" test): `a second HOME_HERO_WIDE hides the first`; `a second BIKE_ISLAND of the same model hides the first, another model's island stays`; `the owner hides a hero image (200) and staff cannot (403)`; `a depth map on a BIKE_ISLAND photo is refused with DEPTH_MAP_MODEL_ONLY`.
  - `public-site.e2e-spec.ts`: `homeHero gives the newest wide and tall hero, null once hidden`; `a model lists only BIKE_MODEL photos and gives island and islandLandmark separately`.
  - `fleet.e2e-spec.ts`: `PATCH saves islandLandmark and null clears it`, audited in `BIKE_MODEL_UPDATED`.
- [ ] **Step 5: Run** `pnpm --filter @motorent/api test -- photos.rules` and the three e2e files — expected FAIL.
- [ ] **Step 6: Implement:**
  - Prisma: `PhotoKind` gains the three values; `enum IslandLandmark { … }` with the six values; `BikeModel.islandLandmark IslandLandmark? @map("island_landmark")`. Migration `20261227000000_home_hero_and_islands`: three `ALTER TYPE "PhotoKind" ADD VALUE …`, `CREATE TYPE "IslandLandmark" AS ENUM (…)`, `ALTER TABLE "bike_models" ADD COLUMN "island_landmark" "IslandLandmark"`. Run `pnpm --filter @motorent/api db:generate`.
  - `photos.rules.ts`: `isSinglePhotoKind(kind)` and `isHideablePhoto({ ownerType, kind })` (model photos as today, plus the hero and island kinds); the hide endpoint uses `isHideablePhoto` instead of `isHideableOwner`.
  - `photos.service.ts`: generalise `replaceShopPhotos` to `replaceSinglePhotos(tx, photo)` for every `SINGLE_PHOTO_KINDS` kind, keyed by owner type, owner id and kind (audit `PHOTO_HIDDEN` per older photo as today); `setDepthMap` checks `kind === 'BIKE_MODEL'`.
  - `fleet.rules.ts` `toBikeModel` maps `islandLandmark`.
  - `public-site.service.ts`: `homeHero` from the newest non-hidden `SHOP` photo of each hero kind (one `findMany`, no N+1); `listed()` filters `photos` to kind `BIKE_MODEL` and adds `island` (newest non-hidden `BIKE_ISLAND`) and `islandLandmark`. Width and height come from the photo row.
- [ ] **Step 7: Run** the api unit and e2e tests above — expected PASS; then `pnpm --filter @motorent/api lint typecheck build`.
- [ ] **Step 8: Commit** `feat(api): hero and island images, island landmark, on the public site`.

### Task 2: A2 — upload the hero images and each model's island

**Files:**

- Modify: `apps/admin/src/components/ui/photo-button/photo-button.tsx`, `use-photo-button.ts`, `apps/admin/src/lib/photos/compress-photo.ts` (+ tests)
- Create: `apps/admin/src/features/settings/components/home-settings-page/{home-settings-page.tsx,home-settings-page.module.css,home-settings-page.test.tsx}`, `apps/admin/src/features/settings/model/use-home-hero.ts`
- Create: `apps/admin/src/features/fleet/components/bike-model-island/{bike-model-island.tsx,bike-model-island.module.css,bike-model-island.test.tsx}`, `apps/admin/src/features/fleet/model/use-bike-model-island.ts`
- Modify: `apps/admin/src/app/app-routes.tsx`, `features/settings/components/settings-page/settings-page.tsx`, `features/fleet/components/bike-model-form/bike-model-form.tsx`, `features/fleet/model/use-bike-model-form.ts`, `features/fleet/components/bike-model-photos/use-bike-model-photos.ts`, `features/fleet/components/bike-model-form-page/bike-model-form-page.tsx`, `src/i18n/messages/vi.json`
- Create: `apps/admin/e2e/home-images.spec.ts`

**Interfaces:**

- Consumes: Task 1 kinds, `SINGLE_PHOTO_KINDS`, `ISLAND_LANDMARKS`, `islandLandmark` on the model, `POST /photos/:id/hide`.
- Produces: `PhotoButton` prop `source?: 'camera' | 'file'` (default `'camera'`, today's behaviour; `'file'` drops `capture`); `compressPhoto(file, { longEdgePx })` with `HERO_LONG_EDGE_PX = 2400` for the hero kinds, `PHOTO_LONG_EDGE_PX` (1600) for the rest; island frame tokens shared with A1 by value: `--ratio-island: 4 / 3`, `--island-bike-width: 56%`, `--island-bike-bottom: 18%`.

- [ ] **Step 1: Write the failing tests:**
  - `photo-button.test.tsx`: `source="file" renders an input without capture`; default keeps `capture="environment"`.
  - `compress-photo.test.ts`: `a hero kind keeps a 2400 px long edge, a model photo 1600 px`.
  - `home-settings-page.test.tsx`: shows two blocks "Ảnh hero cho máy tính" / "Ảnh hero cho điện thoại", each with its preview when a photo exists, a "Gỡ ảnh" button that calls hide, and the size hint; with neither photo it says the hero uses the first bike's photo.
  - `bike-model-island.test.tsx`: shows the island preview with the bike frame outline at the island anchor (`--island-bike-width`, `--island-bike-bottom`), "Tải ảnh đảo", "Gỡ ảnh"; no living-photo button on the island.
  - `bike-model-form.test.tsx`: the landmark select lists the six landmarks in Vietnamese plus "Chưa chọn", and "Chưa chọn" saves `islandLandmark: null`.
  - `use-bike-model-photos.test.ts`: island photos are not in the photo grid and never the cover.
  - `vi-coverage.test.ts` covers the new kinds and landmarks.
- [ ] **Step 2: Run** `pnpm --filter @motorent/admin test` — expected FAIL on the new cases.
- [ ] **Step 3: Implement:**
  - Route `settings/home` (owner only, `RequireAuth roles={['OWNER']}`) and a `links` entry "Trang chủ" in `settings-page.tsx`; page shell copied from `chat-settings-page.tsx`.
  - `useHomeHero()` reads `usePhotos('SHOP', SHOP_PHOTO_OWNER_ID)`, picks the newest non-hidden photo per hero kind, exposes `hide(id)`.
  - `useBikeModelIsland(modelId)` the same for `BIKE_ISLAND`; `BikeModelIsland` card goes right after `BikeModelPhotos` on the edit page, only when the model exists.
  - Landmark `SelectField` in `bike-model-form.tsx` (copy `licenseClass`), empty option → `null`; `NEW_BIKE_MODEL.islandLandmark = null`.
  - `use-bike-model-photos.ts` keeps kind `BIKE_MODEL` only.
  - Copy (vi.json): titles, hints ("Ảnh ngang, tối thiểu 1600 px, người và xe ở giữa; ảnh có mặt người là ảnh công khai trên trang web", "Ảnh đảo: trời, mây và đảo, mặt đảo ở khoảng 80 % chiều cao; xe đứng trong khung nét đứt"), landmark names (Cầu Rồng, Biển Mỹ Khê, Đèo Hải Vân, Bán đảo Sơn Trà, Ngũ Hành Sơn, Phố cổ Hội An), `photos.kinds.*`.
- [ ] **Step 4: Run** admin lint, typecheck, test, build — expected PASS.
- [ ] **Step 5: Write `apps/admin/e2e/home-images.spec.ts`:** the owner uploads a synthetic wide hero (drawn in the page, like `apps/web/e2e/support/seed.ts` `stripedPhoto`) in "Cài đặt → Trang chủ" → preview shows; "Gỡ ảnh" → preview gone; on a model, chooses "Cầu Rồng", saves, uploads a synthetic island → preview with the bike frame; no CSP violation. Check discovery with `pnpm --filter @motorent/admin exec playwright test --list`.
- [ ] **Step 6: Commit** `feat(admin): hero images and each model's island, with its landmark`.

### Task 3: Living photo cut-out mode

**Files:**

- Modify: `packages/living-photo/src/renderer.ts`, `packages/living-photo/src/mount.ts` (+ tests)
- Modify: `apps/web/src/components/bikes/living-photo/{living-photo.tsx,use-living-photo.ts,living-photo.module.css,living-photo.test.tsx}`, `apps/web/src/styles/tokens.css`

**Interfaces:**

- Consumes: 5a `mountLivingPhoto`, `createLivingPhoto`, `canAnimate`, `readEnvironment`, `preloadImage`.
- Produces:
  - `MountOptions.cutout?: boolean` and the renderer option of the same name: when true the uniform backdrop is always `0` (transparent outside the mask) whatever the halo.
  - `LivingPhoto` prop `cutout?: boolean` (default false). When true: frame attribute `data-cutout="on"`; the depth map is preloaded after the photo loads in **both** colour modes (unless Save-Data); the `mask-image` and the transparent living background apply in both modes once `data-mask="ready"`; the shadow/halo under the bike follows the colour mode as today.
  - Fallback: `cutout` with `depthSrc === null`, Save-Data, or a failed map preload → `data-cutout="card"`: the still photo shown as a white-bordered card (tokens `--color-island-card`, `--space-island-card`, `--radius-island-card`, `--shadow-island-card`), no canvas, no mask.
  - Reduced motion or `canAnimate` false with a map → static cut-out (mask) and no canvas.

- [ ] **Step 1: Write the failing tests:**
  - `renderer.test.ts`: `cutout keeps the backdrop at 0 in light mode` (spy on the `u_backdrop` uniform).
  - `mount.test.ts`: `cutout is passed to the renderer`.
  - `living-photo.test.tsx`: `cutout preloads the map in light mode and sets data-mask=ready`; `cutout without a map renders data-cutout=card and no canvas`; `cutout with Save-Data renders the card and never fetches the map`; `cutout with reduced motion masks the still photo and mounts no canvas`; CSS test: `the cut-out mask rule is keyed on [data-cutout='on'][data-mask='ready'] in both modes` (update the 5a rule-shape tests: dark-only masks stay for non-cut-out frames, the backdrop token rule is now two rules — light living and cut-out living).
- [ ] **Step 2: Run** `pnpm --filter @motorent/living-photo test` and `pnpm --filter @motorent/web test -- living-photo` — expected FAIL.
- [ ] **Step 3: Implement** per Interfaces; tokens added in light and dark blocks of `tokens.css` (card white in both modes, card shadow token; dark value of the card follows the dark palette's paper colour).
- [ ] **Step 4: Run** living-photo and web tests, lint, typecheck — expected PASS; the 5a model-page and hero behaviour without `cutout` is unchanged (existing tests stay green).
- [ ] **Step 5: Commit** `feat(web): a cut-out living photo with a card fallback`.

### Task 4: A1 hero, ring chat button, dock gives way

**Files:**

- Create: `apps/web/src/features/site/components/home-hero/{home-hero.tsx,use-home-hero.ts,home-hero.module.css,home-hero.test.tsx}`
- Create: `apps/web/src/features/site/components/ring-chat-button/{ring-chat-button.tsx,use-ring-chat-button.ts,ring-chat-button.module.css,ring-chat-button.test.tsx}`
- Create: `apps/web/src/lib/bikes/shop-availability.ts` (+ test)
- Modify: `apps/web/src/features/chat/components/chat-dock/{site-chat-dock.tsx,chat-dock.tsx,chat-dock-view.tsx,use-chat-dock.ts,chat-dock.test.tsx}`, `apps/web/src/features/site/components/home-page/{home-page.tsx,home-page.module.css,home-page.test.tsx}`, `apps/web/src/app/[locale]/page.tsx`, `apps/web/src/lib/api/site-data.ts` (`SAFE_SITE`), `apps/web/src/testing/msw/public-api.ts`, `apps/web/src/styles/tokens.css`, `apps/web/messages/*.json`, `apps/web/src/lib/i18n/client-messages.ts`

**Interfaces:**

- Consumes: Task 1 `site.homeHero`; `heroModel`, `modelPhotos`, `formatVnd`, `formatEstimate`, `availabilityView`, `chatButtons`, `WechatDialog`, `ThemeDecor`.
- Produces:
  - `shopAvailableToday(models: PublicBikeModel[]): boolean` — true when any listed model's availability is "available today".
  - `HomeHero({ site, models, locale, now })` — server component; root element `id="home-hero"`; H1 server-rendered and never hidden; `<picture>` built with `getImageProps` from `next/image`: tall source for `(max-width: 47.99rem)` (falls back to the wide image when there is no tall one), wide source otherwise, `priority`, explicit `width`/`height`, `alt=""`; no hero image → the hero model photo on the stage (today's layout inside the new stage, no living photo).
  - Price card text: `from {price} /day` with `formatVnd(min dayVnd)` and the `formatEstimate` line when not null; status "Available today" only when `shopAvailableToday`.
  - Entrance (spec §5.8): the price card, then the status dot, fade and rise in one after the other (400 ms each, `--duration-hero-reveal`); the H1 is never animated; reduced motion → no entrance.
  - `RingChatButton({ site, locale })` — client; uses `chatButtons(locale, site, prefill).main[0]`; label `CHAT ON {app} ·` repeated around an SVG circle (`textPath`), rotation 20 s (`--duration-ring`), static with reduced motion; WeChat opens `WechatDialog`; renders nothing when no chat app is enabled.
  - `SiteChatDock` prop `giveWayTo?: string` (an element id). With it, the dock starts hidden (server HTML `data-hidden`), shows once that element leaves the viewport (`IntersectionObserver`, threshold 0) and hides again when it comes back; without `IntersectionObserver` it is always shown. The home page passes `giveWayTo="home-hero"`.
  - Tokens: hero stage background, notch radius, price-card surface, ring text colour (light and dark).

- [ ] **Step 1: Write the failing tests:**
  - `shop-availability.test.ts`: true when one model is available today; false when all are back later or in maintenance; false for none.
  - `home-hero.test.tsx`: `renders the H1 and lead in the server HTML`; `uses the tall source below 48rem and the wide source above, with width and height`; `uses the wide image for both when only wide exists` (Review Focus 1); `without hero images shows the hero model photo and no canvas`; `price card shows the lowest day price and the estimate`; `hides "Available today" when no bike is free today`; `keeps the holiday greeting when a theme is on`.
  - `ring-chat-button.test.tsx`: `links to WhatsApp for en with the label around the circle`; `WeChat opens the dialog`; `renders nothing without chat apps`.
  - `chat-dock.test.tsx`: `with giveWayTo it starts hidden and shows when the element leaves the viewport` (fake observer like `map-tiles.test.tsx`); `hides again when the element returns`; `without IntersectionObserver it is shown` (Review Focus 5).
  - `home-page.test.tsx`: rewrite the hero tests for `HomeHero`; `renders no living photo in the hero`.
- [ ] **Step 2: Run** `pnpm --filter @motorent/web test -- home-hero ring-chat-button chat-dock shop-availability home-page` — expected FAIL.
- [ ] **Step 3: Implement** per Interfaces and the canvas boards (rounded stage with notches via CSS mask, price card bottom-left notch, ring button bottom-right notch, no eyebrow). Strings in all six `messages/*.json`; add any new client namespace to `CLIENT_NAMESPACES`; `SAFE_SITE` and the MSW fixture get `homeHero: { wide: null, tall: null }`.
- [ ] **Step 4: Run** web lint, typecheck, test, build — expected PASS.
- [ ] **Step 5: Commit** `feat(web): the rider photo hero with a ring chat button`.

### Task 5: A1 island section

**Files:**

- Create: `apps/web/src/features/site/components/island-section/{island-section.tsx,use-island-section.ts,island-section.module.css,island-section.test.tsx}`
- Modify: `apps/web/src/features/site/components/home-page/{home-page.tsx,home-page.module.css,home-page.test.tsx}`, `apps/web/src/styles/tokens.css`, `apps/web/messages/*.json`, `apps/web/src/lib/i18n/client-messages.ts`, `apps/web/src/testing/msw/public-api.ts`

**Interfaces:**

- Consumes: Task 1 `model.island`, `model.islandLandmark`; Task 3 `LivingPhoto` `cutout`; `modelPhotos`, `availabilityView`.
- Produces:
  - `IslandSection({ models, locale })` — client; shows the listed models that have a photo (order from the api); hidden when none. Replaces `ModelGrid` on the home page (the bikes page keeps its grid).
  - Title: ICU message with the count, spelled for 1–6 in English ("Three bikes, three corners of Da Nang."), translated in all six languages; lead "Move over a bike and it moves with you. Pick another and fly to its island." with the touch variant "Tilt your phone…" chosen by CSS `(pointer: fine)`.
  - Desktop list (≥ 48rem): each model with its cover thumbnail, `{kind} · {landmark}` (landmark line omitted when null), the selected one marked (`aria-current="true"`); phone: a horizontal chip strip. Prev/next buttons and a counter `01 / 03` formatted with the locale's number format. Links "See the bikes" and "All prices and delivery".
  - Stage: ratio `--ratio-island` (4 / 3); island image `next/image` `fill` cover `alt=""` when present, else the CSS sky with clouds (tokens); the bike is `<LivingPhoto cutout key={model.id} …>` in a box `--island-bike-width` wide, centered, bottom at `--island-bike-bottom`, whose aspect ratio is the cover photo's `width / height` (4 / 3 when unknown) so `cover` never crops the bike; landmark chip on the stage.
  - Motion: on change the new island enters from below and the old one leaves downward (600 ms, `--duration-island`), idle float 6 px over 6 s (`--duration-island-float`); reduced motion → instant swap, no float.

- [ ] **Step 1: Write the failing tests** (`island-section.test.tsx`):
  - `lists every listed model with a photo and marks the first as current`.
  - `next shows the second model's island, bike and landmark`; `prev from the first wraps to the last`.
  - `clicking next three times quickly leaves one canvas and shows the last chosen bike` (Review Focus 4; fake `mountLivingPhoto` counting live mounts, expect destroyed mounts = mounts − 1).
  - `a model without an island image shows the sky stage`; `a model without a depth map shows the white card` (Review Focus 2).
  - `omits the landmark line when islandLandmark is null`; `counter uses the locale's digits` (e.g. `ja`).
  - `home-page.test.tsx`: `renders the island section instead of the model grid`; `hides the section with no model photos`.
- [ ] **Step 2: Run** `pnpm --filter @motorent/web test -- island-section home-page` — expected FAIL.
- [ ] **Step 3: Implement** per Interfaces and the canvas boards "Section đảo · ban ngày/chế độ tối"; tokens in light and dark (sky, cloud, glow, ground shadow, list surfaces).
- [ ] **Step 4: Run** web lint, typecheck, test, build — expected PASS.
- [ ] **Step 5: Commit** `feat(web): bikes on cloud islands, with the living photo cut out`.

### Task 6: e2e, Lighthouse and docs

**Files:**

- Modify: `apps/web/e2e/support/seed.ts`, `apps/web/e2e/support/global-setup.ts`, `apps/web/e2e/living-photo.spec.ts`
- Create: `apps/web/e2e/home-hero.spec.ts`, `apps/web/e2e/island-section.spec.ts`
- Create: `docs/phases/phase-2/F2.11-hero-va-dao.md`; Modify: `docs/phases/phase-2/README.md`

**Interfaces:**

- Consumes: everything above.

- [ ] **Step 1: Seed** (idempotent like `seedModels` and `seedDepthMap`): synthetic wide hero 2400×1350 and tall hero 1200×1500 JPEGs (sky gradient plus coarse asymmetric shapes, drawn in the Playwright page), uploaded as `HOME_HERO_WIDE` / `HOME_HERO_TALL`; a synthetic island 1600×1200 (sky, cloud ellipses, an island shape) as `BIKE_ISLAND` for `e2e-evo`; `islandLandmark: 'DRAGON_BRIDGE'` for evo, `null` for lead. Global setup waits until `/en` serves the hero image and the island before tests start.
- [ ] **Step 2: Write `home-hero.spec.ts`:** the hero image has `width`/`height` and is in the first viewport; H1 visible at once; CLS 0 (`PerformanceObserver`); at 390×844 the `<picture>` uses the tall source; the chat dock is hidden at the top and visible after scrolling past the hero; the ring button links to the first chat app.
- [ ] **Step 3: Write `island-section.spec.ts` and move the home tests of `living-photo.spec.ts` to the island:** the first island shows evo with `data-cutout="on"` and, after a `pointermove`, `[data-living="on"] canvas` (skip on browsers without WebGL as 5a does); exactly one canvas on `/en`; "next" shows lead with the white card (no depth map seeded for lead); reduced motion → no canvas, mask applied; dark mode → mask applied after `data-mask="ready"`. Keep the model-page tests of `living-photo.spec.ts` unchanged.
- [ ] **Step 4: Lighthouse (the controller does this step; implementers never push):** push and read the CI medians for `/en` (hero image is now the LCP candidate). LCP and CLS must stay within `LIMITS`; if only TBT/perf on `/en` fails, home-only overrides within spec §5.7.4 (mobile TBT ≤ 250, perf ≥ 0.90; desktop TBT ≤ 50, perf ≥ 0.95) are allowed with a comment citing the spec; an LCP failure is fixed at its cause (image size, priority, preload), never relaxed.
- [ ] **Step 5: Docs:** `F2.11-hero-va-dao.md` (what the owner does: "Cài đặt → Trang chủ" for the two hero images, the island card and landmark on each model, sizes, privacy note that the hero photo is public; what the visitor sees; fallbacks), plan 5b row "Xong" and F2.11 row in `docs/phases/phase-2/README.md`.
- [ ] **Step 6: Commit** `test(e2e): hero and islands on the site; docs for plan 5b`.
