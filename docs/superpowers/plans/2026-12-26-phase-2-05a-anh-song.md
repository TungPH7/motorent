# Phase 2, kế hoạch 5a: Ảnh sống — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every model photo can carry a "depth map" (depth + bike mask, made in A2 in the owner's browser); A1 turns the photo into a living photo (WebGL parallax, light sweep, shadow/halo) on the home hero and the model detail page, and cuts out the background in dark mode.

**Architecture:** The api stores one PNG per model photo next to the JPEG (new column `depth_storage_key`, `PUT /photos/:id/depth`, `GET /photos/:id/file`) and lists `depthUrl` on the public site. A2 runs two open models with `onnxruntime-web` (BiRefNet lite → mask, Depth Anything V2 Small → depth), packs them into one RGBA PNG and uploads it. A new browser-only package `@motorent/living-photo` (TypeScript source, no build step) holds the WebGL renderer, the input maths and the capability check; A1 mounts it after the page is idle, A2 uses it for the preview.

**Tech Stack:** NestJS 11 + Prisma 7 (api), Vite + React 19 (A2), Next 16 + React 19 (A1), `onnxruntime-web` (MIT), WebGL 1, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-26-trang-chu-song-design.md` (§5.1–5.3, §5.5, §5.7), which amends §6.6 of `docs/superpowers/specs/2026-12-11-motorent-design.md`.

## Global Constraints

- Code and comments in English; docs in Vietnamese. No `any`, no `eslint-disable`, no barrel `index.ts`, no TypeScript warnings.
- UI split: `thing.tsx`, `use-thing.ts`, `thing.module.css`; CSS Modules with tokens only (every colour, size, duration is a token).
- No hard-coded user-facing strings: A1 in 6 locales (`apps/web/messages/{vi,en,ko,zh,ja,fr}.json`), A2 in `apps/admin/src/i18n/messages/vi.json`; the api returns stable `code`s.
- Shared logic lives in `packages/*` or `lib/`, never inside one feature folder.
- Depth map file: PNG, same aspect ratio as its photo (±1 %), long edge ≤ **1024 px**, ≤ **2 MB**; R = depth (near = bright), A = bike mask (255 bike, 0 background, soft edge).
- Only model photos (`ownerType` `BIKE_MODEL`) take a depth map; the right is `Action.Update` on `BikeModel` (the same as hiding a model photo).
- A depth map's storage key changes on every replacement (`/photos/*` is cached a year as immutable).
- Free, permissive models only: Depth Anything V2 Small (`onnx-community/depth-anything-v2-small`, Apache-2.0), BiRefNet lite (`onnx-community/BiRefNet_lite-ONNX`, MIT). No `@huggingface/transformers` (it pulls `onnxruntime-node`).
- A1: no three.js, no GSAP. The living-photo module is loaded only on the first interaction or 3 s after `load` at the next idle moment (as gtag); ≤ ~10 KB gzip. One WebGL canvas per page at most.
- No living photo (static image only) when: `prefers-reduced-motion: reduce`, `Save-Data`, no WebGL, `navigator.deviceMemory` ≤ 2, or the photo has no depth map.
- Lighthouse §4.1 stays for every page; the home page may relax to mobile TBT ≤ 250 ms / perf ≥ 0.90 and desktop TBT ≤ 50 ms / perf ≥ 0.95 **only if the measurement needs it**; LCP and CLS never relax.
- Brand photos (e.g. VinFast's) are never committed; tests use generated images.
- Conventional Commits, subject lower-case first, ≤ 100 chars; body lines ≤ 100 chars; end every commit with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and
  `Claude-Session: https://claude.ai/code/session_01WG6P28VyAo6xrJkhdz1f1Y`.
- Do not run the api e2e (Testcontainers) or a full `pnpm build` locally if drive C: has under 5 GB free; CI runs them.

## Review Focus

1. A depth map whose aspect ratio does not match the photo (owner re-uploads an old map for a newer photo) → `DEPTH_MAP_MISMATCH`, nothing stored (Task 1).
2. A photo hidden after its depth map was made → neither the photo nor its depth map is on the public site (Task 1).
3. A huge or non-model photo sent to the maker → A2 scales it to ≤ 1024 px first; a non-model photo id → `DEPTH_MAP_MODEL_ONLY` (Tasks 1, 3).
4. The owner closes the dialog while ~100 MB of models download → the download aborts, no upload, the button is usable again (Task 4).
5. The canvas swaps in at a different crop than the static image (cover fit) → visible jump; the renderer must draw with the frame's `object-fit: cover` geometry (Task 2 unit test on the fit maths, Task 6 e2e screenshot comparison).

---

### Task 1: API — depth maps for model photos

**Files:**

- Modify: `apps/api/prisma/schema.prisma` (model `Photo`: `depthStorageKey String? @unique @map("depth_storage_key")`)
- Create: `apps/api/prisma/migrations/20261226000000_photo_depth_map/migration.sql`
- Modify: `packages/contracts/src/photos.ts` (constants, `photoSchema.depthUrl`)
- Modify: `packages/contracts/src/public-site.ts:104` (photo item)
- Modify: `packages/contracts/src/errors.ts`, `packages/contracts/src/audit.ts`
- Create: `apps/api/src/modules/photos/png-size.ts`, `apps/api/src/modules/photos/png-size.spec.ts`
- Create: `apps/api/src/modules/photos/depth-file.interceptor.ts`
- Modify: `apps/api/src/modules/photos/photos.rules.ts`, `photos.service.ts`, `photos.controller.ts`
- Modify: `apps/api/src/modules/storage/storage.service.ts` (+ spec)
- Modify: `apps/api/src/modules/public-site/public-site.service.ts:133-135`
- Modify: fixtures/`SAFE_SITE` in `packages/contracts/src/testing/*` that build public photos
- Test: `apps/api/test/photos.e2e-spec.ts`, `apps/api/test/public-site.e2e-spec.ts`

**Interfaces:**

- Produces (contracts, `@motorent/contracts/photos`):
  `DEPTH_MAP_MAX_BYTES = 2 * 1024 * 1024`, `DEPTH_MAP_MAX_EDGE_PX = 1024`, `DEPTH_MAP_RATIO_TOLERANCE = 0.01`;
  `photoSchema` gains `depthUrl: z.url().nullable()` (public address of the map; null when none);
  `photoFilePartSchema = z.enum(['photo', 'depth'])`, `type PhotoFilePart`.
- Produces (contracts, `@motorent/contracts/public-site`): each model photo is
  `{ url: string; depthUrl: string | null; width: number | null; height: number | null }`.
- Produces (errors): `DEPTH_MAP_INVALID` (not a PNG / unreadable), `DEPTH_MAP_TOO_LARGE` (> 2 MB or edge > 1024), `DEPTH_MAP_MISMATCH` (ratio off by > 1 %), `DEPTH_MAP_MODEL_ONLY` (photo is not a model photo). Audit action `PHOTO_DEPTH_SET`.
- Produces (HTTP):
  `PUT /api/v1/photos/:id/depth` multipart field `file` (PNG) → `200 Photo`;
  `GET /api/v1/photos/:id/file?part=photo|depth` → the bytes (`image/jpeg` / `image/png`), `Cache-Control: no-store`; `404` when the part does not exist.
- Produces (api): `pngSize(bytes: Buffer): { width: number; height: number } | null`; `depthStorageKeyFor(photo: { storageKey: string }, nonce: string): string` returning `<storageKey without .jpg>.depth-<nonce>.png`; `StorageService.getPublic(key: string): Promise<{ body: Buffer; contentType: string } | null>`.

- [ ] **Step 1: Write the failing unit tests** in `png-size.spec.ts`:
      `pngSize` returns `{ width: 4, height: 3 }` for a 4×3 PNG made in the test (signature + IHDR); `null` for a JPEG's bytes, for an empty buffer, and for a PNG cut after the signature.
      In `photos.rules.spec.ts`: `depthStorageKeyFor({ storageKey: 'bike-models/m1/c1.jpg' }, 'n1')` is `'bike-models/m1/c1.depth-n1.png'`; `depthMapFits({ width: 1600, height: 1200 }, { width: 1024, height: 768 })` is true, `({1600,1200},{1024,700})` false (ratio), `({1600,1200},{1025,769})` false (edge).
- [ ] **Step 2: Run** `pnpm --filter @motorent/api test -- png-size photos.rules` → FAIL (functions missing).
- [ ] **Step 3: Implement** `pngSize` (read the 8-byte signature, then IHDR width/height big-endian at bytes 16–23), `depthStorageKeyFor`, `depthMapFits(photo, map): boolean` (edge ≤ `DEPTH_MAP_MAX_EDGE_PX` and `|map.w/map.h − photo.w/photo.h| / (photo.w/photo.h) ≤ DEPTH_MAP_RATIO_TOLERANCE`; a photo with null size fits on edge alone), the four error factories next to `photoInvalid()`, the contracts constants/codes/audit action, the migration (`ALTER TABLE "photos" ADD COLUMN "depth_storage_key" TEXT; CREATE UNIQUE INDEX ...`), and `toPhoto` filling `depthUrl` (public URL of `depthStorageKey`, null when absent or the owner is not `BIKE_MODEL`). Run the unit tests → PASS.
- [ ] **Step 4: Write the failing e2e tests** in `apps/api/test/photos.e2e-spec.ts` (owner session, a model photo uploaded as today):
  - `PUT /photos/:id/depth` with a 1024×768 PNG → 200, body `depthUrl` ends with `.png`; `GET /photos/:id/file?part=depth` returns the same bytes with `content-type: image/png`; an audit row `PHOTO_DEPTH_SET` exists.
  - A second PUT → 200 and a **different** `depthUrl`.
  - A 1024×700 PNG → 422 `DEPTH_MAP_MISMATCH`; a JPEG body → 422 `DEPTH_MAP_INVALID`; a 2 MB + 1 byte body → 413 `DEPTH_MAP_TOO_LARGE`; a contract photo id → 422 `DEPTH_MAP_MODEL_ONLY`; a staff user (no `Update BikeModel`) → 403.
  - `GET /photos/:id/file` (default part) returns the JPEG bytes; `part=depth` before any map → 404.
    In `public-site.e2e-spec.ts`: the model's photo item has `depthUrl` (string after the PUT, null before) and `width`/`height`; after `POST /photos/:id/hide` the photo — and so its map — is gone from the list.
- [ ] **Step 5: Implement** the interceptor (`DepthFileInterceptor`, field `file`, limit `DEPTH_MAP_MAX_BYTES`, over-limit → `DEPTH_MAP_TOO_LARGE`), `PhotosService.setDepthMap(actor, id, file)` (in one transaction: load the photo, check owner type and `canManageModels`, check PNG and fit, `putPublic(key, file, 'image/png')` with a fresh `randomUUID()` nonce, update `depthStorageKey`, audit with before/after `Photo`), `PhotosService.readFile(actor, id, part)` (model photos only, `canManageModels`, read from the public bucket), `StorageService.getPublic`, the two controller routes (`@Put(':id/depth')` with `@CheckPolicies(Update BikeModel)` and `@Throttle` as the upload; `@Get(':id/file')` with a `StreamableFile`), and the public-site mapping. Leave the old map object in S3 (no deletes in this plan).
- [ ] **Step 6: Run** `pnpm --filter @motorent/contracts build && pnpm --filter @motorent/api typecheck && pnpm --filter @motorent/api test && pnpm --filter @motorent/api lint` → PASS. The api e2e runs in CI (local only when C: has ≥ 5 GB free: `pnpm --filter @motorent/api test:e2e -- photos public-site`).
- [ ] **Step 7: Commit** `feat(api): depth maps for model photos, served to the site and read back by a2`.

### Task 2: Package `@motorent/living-photo` — renderer, input and capability

**Files:**

- Create: `packages/living-photo/package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `README.md`
- Create: `packages/living-photo/src/{capability,spring,tilt,cover-fit,shaders,renderer,mount}.ts` and `*.test.ts` for capability, spring, tilt, cover-fit, mount
- Modify: `apps/web/Dockerfile`, `apps/admin/Dockerfile` (COPY the package's `package.json` before install, the package after)
- Modify: `apps/web/next.config.ts` (`transpilePackages: ['@motorent/living-photo']`)

**Interfaces:**

- Package: `"name": "@motorent/living-photo"`, `"type": "module"`, `"sideEffects": false`, exports `"./*": { "types": "./src/*.ts", "default": "./src/*.ts" }` (source, no build), scripts `lint`, `typecheck`, `test`. No runtime dependencies.
- Produces:
  - `capability.ts`: `interface LivingPhotoEnvironment { reducedMotion: boolean; saveData: boolean; webgl: boolean; deviceMemoryGb: number | null }`; `canAnimate(env): boolean`; `readEnvironment(win: Window): LivingPhotoEnvironment`; `WEAK_DEVICE_MEMORY_GB = 2`.
  - `spring.ts`: `interface SpringState { value: number; velocity: number }`; `stepSpring(state, target: number, dtSeconds: number): SpringState` (critically damped-ish; dt clamped to ≤ 1/20 s).
  - `tilt.ts`: `interface Tilt { x: number; y: number }` (each clamped to [−1, 1]); `tiltFromPointer(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }): Tilt`; `tiltFromDrag(startX: number, x: number, width: number, base: Tilt): Tilt`; `tiltFromOrientation(beta: number | null, gamma: number | null): Tilt | null`; `breathingTilt(seconds: number): Tilt` (period `BREATH_PERIOD_S = 6`, amplitude `BREATH_AMPLITUDE = 0.25`).
  - `cover-fit.ts`: `coverUv(frame: { width: number; height: number }, image: { width: number; height: number }): { scale: [number, number]; offset: [number, number] }` — the UV transform that reproduces CSS `object-fit: cover; object-position: center`.
  - `renderer.ts`: `type Halo = 'shadow' | 'red'`; `interface LivingPhotoRenderer { setTarget(tilt: Tilt): void; setHalo(halo: Halo): void; resize(): void; start(): void; stop(): void; destroy(): void; readonly firstFrame: Promise<void> }`; `createLivingPhoto(canvas: HTMLCanvasElement, photo: TexImageSource & { width: number; height: number }, depthMap: TexImageSource, halo: Halo): LivingPhotoRenderer | null` (null when WebGL is missing or a shader fails).
  - `mount.ts`: `interface MountOptions { frame: HTMLElement; canvas: HTMLCanvasElement; photoUrl: string; depthUrl: string; halo: Halo; win: Window }`; `mountLivingPhoto(options): Promise<{ destroy(): void; setHalo(halo: Halo): void } | null>` — loads both images, creates the renderer, wires pointer (`pointer: fine`), horizontal drag (touch), `deviceorientation` (when it fires), breathing when idle 2 s, stops drawing when the frame is off-screen (IntersectionObserver) or the tab is hidden; resolves after `firstFrame`; null on any failure.

- [ ] **Step 1: Write the failing tests:**
  - `canAnimate`: true for `{false,false,true,8}`; false when `reducedMotion`, `saveData`, `!webgl`, or `deviceMemoryGb: 2`; true when `deviceMemoryGb: null`.
  - `stepSpring`: from `{0,0}` toward 1 for 60 steps of 1/60 s ends within 0.01 of 1 and never exceeds 1.05; a dt of 1 s behaves like 1/20 s.
  - `tiltFromPointer(150, 50, {left:100, top:0, width:100, height:100})` → `{x:0, y:0}`; at the right edge `x === 1`; outside the rect clamps to ±1.
  - `tiltFromDrag(100, 150, 200, {x:0,y:0}).x` is `0.5`; `tiltFromOrientation(null, null)` is `null`; `tiltFromOrientation(0, 45).x` is `1`.
  - `breathingTilt(0)` equals `breathingTilt(6)` (period) and `|x| ≤ 0.25`.
  - `coverUv({width:400,height:300}, {width:1920,height:1019})`: `scale[1]` is 1, `scale[0]` ≈ `(400/300)/(1920/1019)`, `offset[0]` ≈ `(1 − scale[0]) / 2`.
  - `mountLivingPhoto` in jsdom (canvas `getContext` returns null) resolves `null` and adds no listeners on `win`.
- [ ] **Step 2: Run** `pnpm --filter @motorent/living-photo test` → FAIL.
- [ ] **Step 3: Implement** the modules. Shader (WebGL 1, `shaders.ts`): sample the depth map at the cover-fitted UV, offset the photo UV by `tilt * (depth − 0.5) * STRENGTH` (`STRENGTH = 0.03`, two refinement steps), output colour × mask as premultiplied alpha over a transparent canvas; add a specular band from a normal derived from the depth gradient, lit from the pointer direction, scaled by the mask; draw a soft ellipse under the bike from the blurred mask (grey `shadow` / red `halo`, colour passed as a uniform — the caller reads it from a CSS token). Upload textures with `UNPACK_PREMULTIPLY_ALPHA_WEBGL = false`, `UNPACK_COLORSPACE_CONVERSION_WEBGL = NONE`. Device-pixel ratio capped at 2. Run the tests → PASS.
- [ ] **Step 4: Wire the apps:** add the package to `transpilePackages`, add both Dockerfile COPY lines (install layer: `COPY packages/living-photo/package.json packages/living-photo/`; source layer: `COPY packages/living-photo packages/living-photo`). Run `pnpm install` (no new deps) and `pnpm --filter @motorent/living-photo lint typecheck`.
- [ ] **Step 5: Commit** `feat(living-photo): webgl living photo renderer with pointer, drag, tilt and breathing`.

### Task 3: A2 — making a depth map in the browser

**Files:**

- Modify: `apps/admin/package.json` (`onnxruntime-web` exact current version), `pnpm-lock.yaml`
- Create: `apps/admin/src/lib/living-photo/{model-files,model-cache,backend,tensors,estimators,depth-map-png,make-depth-map}.ts` and `*.test.ts` for model-cache, tensors, depth-map-png, make-depth-map
- Modify: `apps/admin/src/lib/photos/photos-api.ts` (`uploadDepth`, `readFile`)

**Interfaces:**

- Consumes: Task 1 HTTP routes; `DEPTH_MAP_MAX_EDGE_PX`, `PhotoFilePart`, `photoSchema`.
- Produces:
  - `photosApi.uploadDepth(id: string, png: Blob): Promise<Photo>`; `photosApi.readFile(id: string, part: PhotoFilePart): Promise<Blob>`.
  - `type Backend = 'webgpu' | 'wasm'`; `pickBackend(nav: Navigator): Promise<Backend>` (WebGPU when `navigator.gpu.requestAdapter()` gives an adapter).
  - `MODEL_FILES: Record<'mask' | 'depth', Record<Backend, string>>` — Hugging Face `resolve/main` URLs: mask `onnx-community/BiRefNet_lite-ONNX` `onnx/model_fp16.onnx` (webgpu) / `onnx/model.onnx` (wasm); depth `onnx-community/depth-anything-v2-small` `onnx/model_fp16.onnx` (webgpu) / `onnx/model_quantized.onnx` (wasm). Verify the file names against the repos' file lists before pinning.
  - `fetchModel(url: string, onProgress: (loaded: number, total: number | null) => void, signal: AbortSignal): Promise<ArrayBuffer>` — Cache API store `motorent-living-photo-models-v1`; a cached file reports full progress at once.
  - `toChwTensor(image: ImageData, size: { width: number; height: number }, mean: readonly [number, number, number], std: readonly [number, number, number]): Float32Array` — bilinear resize, RGB, `(v/255 − mean)/std`, CHW.
  - `interface Estimator { run(image: ImageData): Promise<Float32Array> }` (a map of `image.width × image.height`, values 0..1); `createMaskEstimator(session)` (input 1024×1024, ImageNet mean/std, sigmoid of the output); `createDepthEstimator(session)` (input 518×518, ImageNet mean/std, min–max normalised so near = 1); both resize their output back to the image size.
  - `packDepthMap(p: { width: number; height: number; depth: Float32Array; mask: Float32Array }): Uint8ClampedArray` — RGBA with R = G = B = depth re-normalised inside the mask (mask ≥ 0.5), A = mask × 255.
  - `fitLongEdge(width: number, height: number, maxEdge = DEPTH_MAP_MAX_EDGE_PX): { width: number; height: number }`.
  - `type MakeStep = 'reading' | 'mask' | 'depth' | 'saving'`; `interface MakeDepthMapDeps { readPhoto(id: string): Promise<Blob>; decode(blob: Blob, maxEdge: number): Promise<ImageData>; estimators: { mask: Estimator; depth: Estimator }; encodePng(pixels: Uint8ClampedArray, width: number, height: number): Promise<Blob>; upload(id: string, png: Blob): Promise<Photo> }`; `makeDepthMap(photoId: string, deps: MakeDepthMapDeps, onStep: (step: MakeStep) => void, signal: AbortSignal): Promise<Photo>`.
  - `createBrowserDeps(backend: Backend, onModelProgress: (loaded: number, total: number | null) => void, signal: AbortSignal): Promise<MakeDepthMapDeps>` — lazy `import('onnxruntime-web')` (or `'onnxruntime-web/webgpu'`), `env.wasm.numThreads = 1`, `env.wasm.proxy = false`, wasm files bundled through Vite `?url` imports (no CDN).

- [ ] **Step 1: Write the failing tests:**
  - `toChwTensor` on a 2×1 image (red, blue) to size 2×1 with mean 0, std 1 gives `[1,0, 0,0, 0,1]`.
  - `packDepthMap` on 2×1 with depth `[0.2, 0.8]`, mask `[1, 0]` → pixel 0 `R = 255` (only masked pixel, renormalised), `A = 255`; pixel 1 `A = 0`.
  - `fitLongEdge(1920, 1019)` → `{ width: 1024, height: 543 }`; `fitLongEdge(800, 600)` → unchanged.
  - `fetchModel` with a fake `caches` and `fetch`: first call fetches and stores, second call does not fetch; an aborted signal rejects with `AbortError`.
  - `makeDepthMap` with fakes: steps arrive in order `reading, mask, depth, saving`; `decode` is called with `maxEdge` 1024; the uploaded blob is the encoder's; an abort between `mask` and `depth` rejects and never calls `upload`.
- [ ] **Step 2: Run** `pnpm --filter @motorent/admin test -- living-photo` → FAIL.
- [ ] **Step 3: Implement** the modules (add the dependency with `pnpm add onnxruntime-web@<latest exact> --filter @motorent/admin`). Run the tests → PASS; `pnpm --filter @motorent/admin typecheck lint` → PASS.
- [ ] **Step 4: Verify in a real browser** (Claude in Chrome, A2 dev server, a model photo of the local stack): one run on WebGPU completes and the PNG decodes with the photo's ratio. Note the timings in the report.
- [ ] **Step 5: Commit** `feat(admin): make a living photo depth map in the browser with open models`.

### Task 4: A2 — the living photo on the model photo card

**Files:**

- Create: `apps/admin/src/features/fleet/components/living-photo-maker/{living-photo-maker.tsx,use-living-photo-maker.ts,living-photo-maker.module.css,living-photo-maker.test.tsx}`
- Create: `apps/admin/src/features/fleet/components/living-photo-preview/{living-photo-preview.tsx,use-living-photo-preview.ts,living-photo-preview.module.css,living-photo-preview.test.tsx}`
- Modify: `apps/admin/src/features/fleet/components/bike-model-photos/bike-model-photos.tsx` (render the maker per visible photo)
- Modify: `apps/admin/src/i18n/messages/vi.json` (`fleet.livingPhoto.*`)
- Modify: `apps/admin/Caddyfile` (CSP)
- Modify: `apps/admin/package.json` (dependency `@motorent/living-photo: workspace:*`)
- Test: `apps/admin/e2e/living-photo.spec.ts`

**Interfaces:**

- Consumes: Task 3 `pickBackend`, `createBrowserDeps`, `makeDepthMap`, `MakeStep`, `photosApi.readFile`; Task 2 `mountLivingPhoto`.
- Produces: `useLivingPhotoMaker(photo: Photo): { state: MakerState; start(): void; cancel(): void }` with `type MakerState = { kind: 'idle' } | { kind: 'downloading'; percent: number | null } | { kind: 'working'; step: MakeStep } | { kind: 'error'; code: string }`; on success it invalidates the photo list query (the card then shows "Đã có ảnh sống").

- [ ] **Step 1: Write the failing component tests** (Vitest + Testing Library, `makeDepthMap`/`createBrowserDeps` mocked):
  - a photo with `depthUrl: null` shows "Chưa có ảnh sống" and a "Làm ảnh sống" button; with a `depthUrl` shows "Đã có ảnh sống", "Làm lại" and "Xem thử";
  - clicking the button shows the download percent, then the step labels, then the list is invalidated;
  - "Hủy" during the download aborts the signal and returns to `idle`; an error shows the translated `code`;
  - at a viewport narrower than 64rem (`matchMedia` false) the button is replaced by "Làm ảnh sống trên máy tính".
  - `LivingPhotoPreview` mounts `mountLivingPhoto` with object URLs from `photosApi.readFile(id,'photo')` and `(id,'depth')`, revokes them on close.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the components, messages (Vietnamese, e.g. `fleet.livingPhoto.none` "Chưa có ảnh sống", `.ready` "Đã có ảnh sống", `.make` "Làm ảnh sống", `.remake` "Làm lại", `.preview` "Xem thử", `.cancel` "Hủy", `.desktopOnly` "Làm ảnh sống trên máy tính", `.downloading` "Đang tải bộ xử lý ảnh ({percent}%)", step labels, `.hint` "Ảnh chụp trong studio, nền trơn, góc chéo 3/4 cho ảnh sống đẹp nhất", and the four `errors.DEPTH_MAP_*`), and the CSP: `script-src 'self' 'wasm-unsafe-eval'`, `img-src` adds `blob:`, `connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co`. Run the tests → PASS.
- [ ] **Step 4: Write the A2 e2e** `living-photo.spec.ts` on the stack: seed a model photo and a depth map through the api (PUT a 1024×768 PNG made with a canvas), open the model's page, expect "Đã có ảnh sống"; open "Xem thử" and expect a `canvas` inside the dialog; check the response CSP of `/` contains `'wasm-unsafe-eval'`. (The real models are not run in CI.)
- [ ] **Step 5: Run** `pnpm --filter @motorent/admin test typecheck lint` → PASS (e2e in CI).
- [ ] **Step 6: Commit** `feat(admin): make, redo and preview a model photo's living photo`.

### Task 5: A1 — living photo on the home hero and the model page

**Files:**

- Create: `apps/web/src/lib/browser/run-when-idle.ts` (+ test); Modify: `apps/web/src/lib/measurement/load-gtag.ts` to use it (its tests stay green)
- Create: `apps/web/src/components/bikes/living-photo/{living-photo.tsx,use-living-photo.ts,living-photo.module.css,living-photo.test.tsx}`
- Modify: `apps/web/src/lib/photos/model-photos.ts` (+ test): `modelPhotos(model): { src: string; depthSrc: string | null }[]`
- Modify: `apps/web/src/features/site/components/home-page/home-page.tsx` (+ test), `apps/web/src/features/bikes/components/bike-detail-page/bike-detail-page.tsx` (+ test)
- Modify: `apps/web/src/styles/tokens.css` (shadow and halo tokens), `apps/web/package.json` (dependency `@motorent/living-photo: workspace:*`)

**Interfaces:**

- Consumes: Task 1 public photo item; Task 2 `canAnimate`, `readEnvironment`, `mountLivingPhoto`, `Halo`.
- Produces:
  - `runWhenIdle(win: Window, run: () => void, options: { idleTimeoutMs: number }): () => void` — first of `pointerdown | pointermove | keydown | scroll | touchstart`, or `idleTimeoutMs` after `load` at the next idle moment; returns a cancel. `LIVING_PHOTO_IDLE_MS = 3000`.
  - `modelPhotos(model)` returns `/photos/<key>` paths for both files (`depthSrc` null when the map is missing or not a public key); `modelPhotoPaths` keeps working (maps `src`).
  - `<LivingPhoto src depthSrc alt sizes priority className />` (client component): renders the same `next/image` as today; when `depthSrc` is set, adds `data-depth` and, in dark mode, CSS `mask-image: url(depthSrc)` on the image plus a red halo pseudo-element; after `runWhenIdle`, if `canAnimate(readEnvironment(window))`, mounts a canvas over the image with `mountLivingPhoto` (halo `red` when `:root[data-mode='dark']`, else `shadow`, kept in sync with a `MutationObserver` on `data-mode`), then sets `data-living="on"` on the frame which hides the image (opacity 0, still in the layout).
- [ ] **Step 1: Write the failing tests:**
  - `runWhenIdle`: runs once on the first `pointermove`; runs after `load` + timeout + idle; the cancel stops both.
  - `modelPhotos` maps `{ url, depthUrl }` to `/photos/...` pairs and drops a foreign `depthUrl` to null.
  - `LivingPhoto` without `depthSrc` renders only the image (no canvas, no `data-depth`); with `depthSrc` and `canAnimate` false renders no canvas after the idle callback; with `canAnimate` true calls `mountLivingPhoto` once with the frame and `halo: 'shadow'`, and switches to `'red'` when `data-mode` becomes `dark`.
  - `HomePage` passes the hero's `depthSrc`; `BikeDetailPage` passes `depthSrc` for the first photo only.
- [ ] **Step 2: Run** `pnpm --filter @motorent/web test -- living-photo run-when-idle model-photos home-page bike-detail-page` → FAIL.
- [ ] **Step 3: Implement.** The mount is `import('@motorent/living-photo/mount')` inside the idle callback (its own chunk). The image keeps `loading="eager"`, `fetchPriority="high"` on both pages; the canvas is `position: absolute; inset: 0` inside the existing frame, `touch-action: pan-y`. Run the tests → PASS; `pnpm --filter @motorent/web typecheck lint` → PASS.
- [ ] **Step 4: Verify in Chrome** (Claude in Chrome, profile "An", local web against the dev api with a seeded depth map): pointer, drag (DevTools mobile emulation), breathing, dark mode cut-out and red halo, and no jump at the swap (screenshot before/after the swap, same crop).
- [ ] **Step 5: Commit** `feat(web): living photo on the home hero and the model page`.

### Task 6: e2e, Lighthouse and docs

**Files:**

- Modify: `apps/web/e2e/support/seed.ts` (seed a depth map for `e2e-evo`'s photo)
- Create: `apps/web/e2e/living-photo.spec.ts`
- Modify: `apps/web/lighthouserc.cjs` (home-page assertions only if the CI measurement needs them)
- Create: `docs/phases/phase-2/F2.10-anh-song.md`; Modify: `docs/phases/phase-2/README.md`, `README.md` (plan table, feature table)

**Interfaces:**

- Consumes: everything above.

- [ ] **Step 1: Seed:** after the `e2e-evo` photo upload, draw a 1024×768 depth map in the Playwright page (radial depth, an ellipse mask with a soft edge), `PUT /api/v1/photos/:id/depth`; skip when the photo already has `depthUrl`.
- [ ] **Step 2: Write the e2e** `living-photo.spec.ts`:
  - `/en`: within 10 s after a `pointermove`, `[data-living="on"] canvas` is visible, no console errors, and the cumulative layout shift observed with a `PerformanceObserver` is 0;
  - `/en` with `reducedMotion: 'reduce'`: after 6 s no canvas, the image visible;
  - `/en/bikes/e2e-evo`: a canvas over the first gallery photo only (exactly one canvas on the page);
  - dark mode (`colorScheme: 'dark'`): the hero image has a computed `mask-image` containing `.depth-` and `.png`.
  - Before/after-swap screenshots of the hero frame differ by < 2 % of pixels (Review Focus 5).
- [ ] **Step 3: Run locally** `pnpm --filter @motorent/web test:e2e -- living-photo` against the local stack if it is up; otherwise rely on CI.
- [ ] **Step 4: Lighthouse:** push, read the CI Lighthouse medians for `/en` and `/en/bikes/e2e-evo`. If a home assertion fails only on TBT/perf, set home-only overrides within the spec's ceiling (mobile TBT ≤ 250, perf ≥ 0.90; desktop TBT ≤ 50, perf ≥ 0.95) with a comment citing the design §5.7; the model page keeps §4.1 — if it fails, fix the cause (load later), do not relax.
- [ ] **Step 5: Docs:** F2.10 (what the owner does: open a model in A2 on a computer, "Làm ảnh sống", wait for the first download ~100–200 MB, "Xem thử"; studio photo hint), plan 5a row "Xong" and F2.10 row in both READMEs, the plan link in the Phase 2 table (plan 5 split into 5a/5b/5c).
- [ ] **Step 6: Commit** `test(e2e): living photo on the site; docs for plan 5a`.
