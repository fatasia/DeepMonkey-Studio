# Changelog

All notable changes to Deep Monkey Studio are recorded here. The format follows Keep a Changelog, and releases use Semantic Versioning.

## Unreleased

- Add Meshy as a text-to-3D provider in the model-generation workbench, with server-side API key configuration and GLB import.
- Add public npm SDK and Studio launch commands (`npm i deepmonkey`, `npx deepmonkey`, `npx deepmonkey-studio`) and an eight-template scaffolder with Codex / Claude Skills. Publish native Rust, geometry and standalone Deep2D crates; stage verified runtime archives without changing the 0.2.0 release tag. Windows x64 includes pruned server dependencies and reuses the runtime on later launches.
- Open the Pages demo on the project workbench, add engine-switch screenshots and concise AI setup to both READMEs, and remove unused root artifacts.

## 0.2.0 — 2026-10-08

- Align Deep WebGPU/WASM zoom with Three; coalesce camera input, retain prepared runtimes, cache decoded assets and specialize material pipelines. SMT cold preparation measured about 3.5 s (WebGPU) and 5.8–6.3 s (WASM); reloads took 4.4–4.7 s. WASM linear memory fell from about 220 to 124 MiB.
- Generate texture mipmaps on GPU, avoid duplicate CPU texture planes, fix frozen desktop texture loading, and transfer runtime assets in compressed binary packages.
- Document Codex and Claude Skills, eight SDK templates, MCP authentication and scene editing.
- Publish Windows editor installers, a frozen SMT Windows viewer, source and offline Docker archives with SHA-256 checksums. Deploy the complete Web frontend, browser example and videos through GitHub Pages.

- Close out the three-engine switching batch: worker-side canonical re-hash (`compute_runtime_package_canonical_hash`) with prevalidated `set/update_scene_viewer` fast paths, the WASM package cache raised to 256 MiB (the real 159.9 MB SMT package now caches), cross-compilation asset decode cache, idle author-package prewarming, and a compile-lookup short circuit — WASM round-trip switching drops from 18.2 s to ~0.6 s, WebGPU warm switching to ~0.4 s, and the diagnostics preflight no longer hangs forever when `requestAdapter` stalls (8 s timeout). Solid-environment contract v10 ships the studio gradient background consumed by a new fullscreen background pass, matching the three.js studio palette.

- Add editable data pipelines and ontology graph connections, preserving authoring history and published ontology versions. Improve Deep texture/UV handling, production cluster-LOD and RT paths, slider previews, and offline resource delivery. The 0.2.0 release record is in `docs/releases/0.2.0.md`.

- Extend the render-engine fixture benchmark (`apps/web/benchmarks/render-engine`, gate `benchmark:render-engines`) with Babylon.js WebGPU 9.29.0 (exact-pinned) and the product's own Deep WebGPU backend (via `DeepWebGpuBackend` + `ThreeProjectionBridge`, same fixture scene construction as the three.js runtimes); triangle counts are guarded per case against a 1% total tolerance (three.js topology parity: sphere/torus built as explicit VertexData, all engines report 73,842 / 614,294 triangles), Babylon shares cloned geometry for rebuild parity, GPU frame times come from timestamp queries in milliseconds, and additional engines join through `BIM_STUDIO_RENDER_BENCHMARK_ENGINES` opt-in while the release gate default matrix stays `three-webgl,three-webgpu`. The benchmark program spec (`docs/specs/render-benchmark-program-20261007.md`) records industry-standard metric definitions (frame-time percentiles, 1% Low FPS, jank rate, INP/LCP alignment, throughput scan) and the native reference-table protocol (Deep Native vs Unity Windows IL2CPP, externally timed, never mixed with browser numbers).
- Fair-comparison gate static sampling (`gate-deep-fair-comparison.mjs`) now persists raw frame-interval samples and reports industry-standard tail metrics alongside percentiles: 1%/5% Low FPS and jank counts over 16.7 ms / 20 ms / 2× median.
- Unify the license front matter across `LICENSE`, `LICENSE.zh-CN.md` and the Unity bridge package by dropping the OSI-disclaimer sentence (the "source-available" classification and all ethical-restriction clauses are unchanged) and drop the matching governance assertion so `pnpm gate:repository` matches the file.
- Add explicit CODEOWNERS coverage for repository policy, security, licensing, and release files; align the pull request contribution attestation with the current project license without restating a superseded legal identifier.

- Add the 3-minute Chinese system introduction video, cover and subtitles to the README, covering asset import, data integration, AI workflows, Deep Engine and delivery.

- Add a fair same-scene comparison harness (`apps/web/scripts/gate-deep-fair-comparison.mjs`) that resets the camera through the studio UI, samples static frame pacing, fixed-pose pixel determinism guards and an identical 120-step input trajectory across the WebGL, Deep WebGPU and Deep WASM backends, reporting pointer-to-submit/GPU-completion percentiles with black-frame and luminance guards; the first baseline shows WASM frame pacing at parity with WebGL while Deep WebGPU tail latency and both Deep submit paths remain the measured bottlenecks.
- Restore the Deep Monkey Community Source License 1.0 (`DMCSL-1.0`) as the sole project license (2026-09-25 owner decision), superseding the interim MIT-plus-ethical-restrictions text: `LICENSE` and `LICENSE.zh-CN.md` return to the community source license, `LICENSE-RESTRICTIONS.md` is removed, and README, `LICENSING.md`, `AGENTS.md`, contribution terms, package metadata, and governance assertions are back on the `LicenseRef-Deep-Monkey-Community-1.0` wording.
- Ship a root-level `docker-compose.yml` for the fixed PostgreSQL + MinIO storage topology with pinned upstream images, explicitly named persistent volumes (`bim_studio_postgres_data` / `bim_studio_minio_data`), `pg_isready` and `mc ready` health checks, and required-credential injection through `.env` only (extend `.env.example` with `MINIO_ROOT_*`, port and volume entries); add `docs/deployment.md` covering one-command startup, initialization, health checks, backup/restore and upgrade cautions, and reference it from a new "Quick deploy" section in both READMEs. The application itself still runs bare-metal through `pnpm studio` (no application image is included).
- Freeze the exact Windows player bytes used for Native scene window verification into each publication, so later service upgrades cannot break historical downloads or silently substitute another engine build.
- Freeze project-owned Dashboard MP4 bytes into a content-addressed, budgeted Native package resource and continuously update muted autoplay/loop BGRA textures through Windows Media Foundation, while keeping audio, playback controls and seek explicitly gated.
- Preserve folded layer selections during Ctrl/Cmd selection, keep dashboard group controls on one row, and allow locked dashboard layers to be inspected with read-only properties.
- Replace the default Web, desktop, installer and packaged-client logo with the champagne alpaca; preserve the selected PNG master and generate consistent icons with tighter transparent margins.
- Keep the scene editing toolbar centered in narrow viewports; move orientation shortcuts below the cube to avoid overlap.
- Validate fixed multibody revolute chains across native and WASM physics, including live joint states and topology rejection.
- Skip unchanged instance-history and spot-shadow uniform uploads while preserving redraws and failed-update rollback.
- Bind non-SpatialAA PBR presentation captures to the executed pipeline's exact WGSL source and reject unrelated shader provenance.
- Validate fixed revolute position motors and bidirectional limits across native and WASM physics; preserve existing joint-frame golden hashes.
- Add optional PBR frame capture with feature-specific pass plans, submission markers and explicit shader source-map bindings; repair SSR-only geometry outputs and composite shader compilation.
- Reuse the bounded Windows Job executor for SolidWorks diagnostic geometry and E57 inspection blocks; verify output identity while keeping these research profiles out of ready model publication.
- Deliver cancellation requests across conversion service instances through persisted lease intent, and reject successful publication after cancellation wins.
- Preserve material-colored single-bounce light and source HDR emission in baked GLBs; add an explicit 64-sample quality option without changing existing fast presets.
- Fence conversion workers with database-backed leases; preserve active jobs on another service, stop lost owners and recover expired attempts without replacing existing ready assets.
- Support authored point-light shadows across six faces in Native packages, including offline Windows delivery and a bounded combined point/spot shadow budget.
- Repair the final known X_T surface-witness mismatch in the 109-file research corpus by recovering intersection supports from actual adjacent faces; production geometry certification remains separate.
- Preserve authored spot-light shadows in Native scene packages, including per-material casting and receiving, floating origins and offline Windows delivery.
- Add a diagnostic SolidWorks display-mesh export for five fixed real samples, retaining source identities, geometry and unresolved ownership without promoting previews to ready models.

- Reject stale PostgreSQL metadata snapshots with an atomic revision check, preserving newer conversion publications across competing API instances.

- Support authored point and spot lights in Native scene packages, including distance falloff, cone angles and floating origins; local shadow casting remains gated.

- Repair four more proven 3DM surface boundaries within the existing 0.01 mm budget, preserving all 41 faces in the verified partial-preview sample.

- Reject altered results from repeated terminal conversion callbacks; identical retries no longer rewrite publications or reclaim a newer attempt's model pointer.

- Preserve authored directional-light color, strength, direction and shadow settings in Native scene packages; fix interpolated material flags corrupting shadow reception.

- Customize Dashboard and Scene Windows package names and icons at download time, with product defaults and matching window, taskbar and executable resources. Verified Scene publications now download as standalone EXEs.

- Consume package branding in Three WebView builds, including installer icons; fix duplicate window creation and remove the editor title bar from published clients.

- Keep the published scene canvas fitted to its viewport after resizing and on high-DPI displays, without changing the authored camera or shadow buffer policy.

- Render Native Dashboard text at its display density and reuse bounded, verified glyph results during candidate compilation.

- Build the Dashboard static Web runtime with API production artifacts; expose available download formats and validate publication identity, resource paths and font licenses before packaging.

- Apply runtime package deltas through the Native file watcher and retain the last presented package when an update fails.

- Isolate conversion attempts and publish validated resources with their model metadata; failed or cancelled retries preserve the previously ready model.

- Skip the default Bloom chain for pure-2D runtime packages at the production entrypoints (run, verify, package-live); Bloom targets are no longer allocated and forward targets stay 1×1 with pixel-identical output.

- Use 1×1 forward targets for plain pure-2D Native output, preserving HDR background and ACES; Bloom, fog, probes and 3D retain full-size targets.

- Correct Native forward-target memory estimates to include multisampled depth; document the HDR background dependency before trimming the pure-2D render path.

- Preserve imported material alpha and depth-write policy when restoring scene opacity; repeated shared-material updates do not compound opacity or repeatedly invalidate shaders.

- Verify uploaded Dashboard backgrounds and chart headings through HTTP publication and actual ZIP, DMDA and standalone EXE playback, preserving page ownership and frozen package identity.

- Check frozen publication resource budgets before copying bytes, and reuse the content digest for catalog and manifest validation.

- Resolve JT instance materials from their assembly paths, sharing geometry across material variants and retaining explicit missing or ambiguous provenance.

- Verify presented Dashboard background atlases against frozen page ownership and pixel hashes without counting them as authored widgets or fonts.

- Compose page background atlases through an explicit background producer, preserving system-layer order and checking memory budgets before decoding. Unconfigured hosts keep backgrounds deferred.

- Bind frozen page images to compiler input and compilation hashes; reject mismatched page URLs, duplicate owners and non-image bindings.

- Freeze project-owned Dashboard page background images with page ownership and shared-resource deduplication; Native background rendering is still pending.

- Stop cancelled Dashboard downloads after manifest lookup, before allocating and serializing offline archives.

- Repair proven planar 3DM source edges with bounded local retriangulation, preserving existing vertices and the 0.01 mm error budget; the verified sample remains a partial preview.

- Reclaim expired Dashboard candidate packages when registering new candidates, preserving live downloads and scoped access.
- Compile frozen chart headings through the configured trusted layout host into Native text atlases; offline clients need no browser for these headings.

- Bound Native text producer file reads to their initial size, avoiding a second concatenation buffer and rejecting mid-read changes.

- Check Dashboard raster budgets before copying resources and pixels; copy typed-array views without duplicating unused backing-buffer bytes.

- Give standalone Native clients a dark system title bar with stable application names, F11 fullscreen, and Escape restoration after active editing actions.

- Reuse a staged Native renderer when full-package presentation skips a frame; rebuild after a recovery signal and publish only after presentation succeeds.

### Dashboard offline packages

- Bound deployed EXE reads to the initial file size, reject concurrent changes, and check cancellation between chunks when building offline packages.

- Reject Native presentation evidence that maps a drawn layer to an author node on a different page.

- Compile multi-page layouts from one validated document snapshot, preserving the published entry page and avoiding repeated whole-document copies.

- Accept verified system background draws during Native window validation without counting them as rendered author nodes or fonts.

- Resolve offline entry pages from the published snapshot and ignore late failures from superseded downloads.
- Compile page background colors beneath authored content; version the compilation recipe so earlier evidence cannot identify the changed compiler output. Background images and cross-host visual parity remain unverified.

### Native scene updates

- Retry live package and packet reads after temporary file locks clear, even when the file timestamp and size have not changed.

- Keep previous GPU scene resources until full live or dropped packages present successfully; restore the old surface on candidate failure and defer minimized-window rebuilds.

- Apply the same presentation barrier to live RuntimePackage scene and shader updates, with separate retry routes for 3D and Deep2D content.

- Publish live RenderPacket content only after a successful surface presentation; keep the previous scene through skipped frames and retry only the latest candidate after recovery.

- Preflight scene resource budgets and revisions without mutating cache state; reject inadmissible dropped packages before preview rendering and recheck at commit.

### GPU transient resources

- Report deduplicated device-owned buffer and texture memory, candidate overlap peaks, and unknown allocations in frame metrics.

- Bound pooled frame textures to a configurable byte budget, evict only submitted idle targets, and report budget refusals without destroying in-flight textures.

### Viewer scheduling

- Preserve redraw requests raised during rendering, including the final pose when continuous animation stops inside a frame.

### Deep2D experimental compatibility

- Publish display-only live updates after successful presentation; retain the old content on skipped frames and retry the latest candidate with bounded backoff.

- Keep native file watchers alive while a source is missing and validate the first poll; verify X bad-file recovery without replacing the displayed frame or recovery checkpoint.

- Watch explicit X package files with `--x-package-live`, reuse the active renderer for display-only changes, and evaluate candidates without holding the publication lock.

- Cancel and join native package and RenderPacket file watchers when their window transport closes.

- Replace X packages by dropping them into an explicitly opened X window; reuse the existing background loader and GPU candidate transaction while keeping ordinary viewers isolated.

- Compile verified ECharts/ZRender rect deltas into explicit X display packages, preserving bar geometry and rejecting incomplete or stale snapshots.

- Renew successful X window worker sessions after 1024 requests without resetting host epochs; keep errors terminal and reclaim each old process before replacement.

- Route X window pointer and supported keys through a bounded input queue, coalesce consecutive pointer moves, and preserve the host Escape action.

- Evaluate bounded X window ticks off the UI thread, reuse unchanged presented layers, and cancel/reclaim the isolated worker on exit or package replacement.

- Open explicit X package snapshots in the native viewer and checkpoint them only after GPU presentation; keep window recovery separate from headless evaluation snapshots.

- Reuse one LPAC worker across X ticks with bounded framed IPC, cumulative process limits, explicit cleanup, and a 4 MiB aggregate diagnostic receipt budget.

- Execute bounded multi-tick X packages through the isolated native worker and Painter; verify the frozen template before rebinding host inputs and retain the last successful output on failure.

- Bound Windows workers to a Job before execution; limit process-tree memory, CPU time and process count, and reclaim descendants and inherited pipes on cancellation or failure. File/network permissions and packaged runtime integration remain pending.

- Run the closed X ABI in a separate worker with bounded IPC, receipt hashes, cancellation and timeout checks. Keep publication behind the existing epoch check; OS-level sandboxing and packaged runtime integration remain pending.

### Industrial conversion validation

- Reject GLB outputs with non-finite positions, invalid or out-of-range indices, and incomplete triangle primitives before publication.

### Dashboard content and portable packaging

- Add the trusted Chromium measured-layout contract: a server-owned capture host returns only measurements while freeze manifest, data and font byte hashes are bound server-side; verify cancellation (pre-aborted, mid-flight with the page closed, late responses), missing-font failures, font hash changes and repeat-capture hash identity end to end in real Chromium.

- Report a replaced candidate as a concurrent request instead of a generic invalid candidate, including when compilation observes cancellation itself.

- Generate the Dashboard deployment bundle during API build and development startup. Verify production imports and provide a standalone author-data chart test guide.

- Freeze published author sample data using the same metric conversion as Web preview. Reject executable downloads when the deployed player bytes have changed.

- Download verified candidates directly as a standalone EXE. Preserve font coverage when a table or text widget compiles into multiple drawing layers.

- Build a standalone Windows EXE with the runtime package and licenses embedded. Launch without arguments or sidecar files; inspect notices with `--licenses`.

- Fix offline downloads rejecting compiled page identities. Validate the shared authored-to-runtime page mapping and retain unused fallback fonts in the archive without claiming they were rendered.

- Enable Dashboard candidate and portable download routes through explicit server deployment configuration, including a frozen font catalog and real native window verification.

- Resolve frozen Dashboard inputs from published applications, project image assets, saved datasets and pipelines. Reject source changes during compilation.

- Add deployment-configured ZIP downloads with candidate scope and expiry checks after compression. Bind text producer evidence to emitted atlas bytes for native window verification.

- Compile frozen Dashboard resources and data through the existing Native text and image producers, preserving font faces and explicit fallback order.
- Package validated Dashboard archives with a Windows player, licenses and a PowerShell launcher that checks file hashes before launch. Formal publication wiring and full window acceptance remain pending.

### Dashboard page input

- Route updates without an explicit page ID to their captured source page. Ticks and chart data updates continue after switching away from the entry page; stale and cross-page events remain rejected.

### Dashboard color correction

- Convert authored CSS colors to linear RGB at Native path inputs while keeping text/image pixels in sRGB. Fix overly bright shapes and backgrounds; regenerate producer golden packages and verify three authored colors on a real sRGB GPU target.

### Dashboard resource preparation

- Separate resource prewarm planning and lifecycle from geometry bake policy so v5 dashboards can prepare without the 3D LOD dependency. Reject publish/dispose reentry during commit to protect active resource ownership.

### Dashboard frozen content

- Compile author text and images into multi-page Dashboard packages using explicit font/image bytes, measured text styles, real Native glyphs and Sharp image decoding. Preserve node mappings and verify source, producer and pixel identity.
- Keep unsupported appearance and runtime behavior visible in the capability report; publication remains unavailable until the remaining delivery checks pass.

### Frozen text compilation

- Add CPU text rasterization from explicit font bytes with SHA-256 and face-index checks, real wrapping and alignment, full-text missing-glyph checks, and actual font-use evidence. Keep existing system-font APIs unchanged.
- Add `--rasterize-text` and a bounded Node process adapter that verifies request, pixel and executable identity, handles cancellation and timeout, and preserves existing output files on failure.

### Dashboard composition runtime

- Add v5 packages for multiple pages, independent charts and static Deep2D layers, preserving older package contracts. Native input, data updates and replay commit together only after a whole frame presents successfully.
- Preserve atlas tint and clipping across layers, isolate path-cache identities, and clean removed paths once per completed page. Retry skipped frames with backoff and rebuild lost surfaces without publishing rejected CPU state.

### Runtime package foundation

- Add TypeScript camera v3 and single-chart v4 package producers and validators, compiled ChartIR reads, revision-checked data updates and fixed-step simulation. Preserve legacy package versions and static dashboard packaging.

### Shared scene script protocol

- Move scene API identity and script compatibility checks into Contracts while preserving the SDK exports and constant values. Add an SDK adapter that copies persisted scripts into runtime modules, allowing publication checks to use Contracts without depending on the runtime SDK.

### Browser image decoding

- Add `@bim-studio/deep-engine/browser-image-decoder`, a host-injected decoder factory that keeps browser APIs outside the engine core. The Lab adapter owns bitmap/canvas access; cancellation and failed pixel reads still release the bitmap, and decoded bytes have independent ownership.

### Native text correctness and engineering gates

- Fix IME deletion redo and grapheme-boundary edits, including combining marks, emoji sequences and CRLF. Undo/redo restores text metadata and caret together; failed commits preserve composition.
- Add `TextChange.previous_end_cluster` and atomic revision-exhaustion errors. Reuse the existing locked unicode-segmentation dependency for full grapheme boundaries.
- Split Native text, chart, cache and window modules by responsibility and restore strict Clippy checks. Correct soft-wrap width accounting and legacy editor selection movement.
- Remember cancelled, timed-out, settled and failed invocation IDs in a shared bounded FIFO window, rejecting reuse before late callbacks can target a new command. Hosts must still keep invocation IDs unique after eviction.

### Deep2D chart packages

- Add a font identity and capability matrix that hashes each installed face's font data (FNV-1a, stable across machines) instead of trusting family names, models source and license status explicitly, keeps system fonts out of the artifact by default, and reports missing-versus-license-blocked families as distinct object-level reasons; also split family existence from shaping coverage because the shaper silently falls back to other installed fonts.
- Add an IME transaction session over the versioned text IR: composition never touches the committed document, commit travels the single edit path, blur cancels in-flight composition, undo and redo are per-transaction, and deletion is cluster-scoped so emoji and combining sequences are never split.
- Add the N0 behavior IR and command bus with a closed command enum, two-phase submit/settle so cancellation is real rather than compensating, idempotency keys consumed at submit, double-checked CAS, host capability gating that rejects instead of degrading, bounded in-flight and timeout budgets, and observable counters for every rejection path.

- Add `TextDocumentV1`, a versioned text IR carrying text, style spans, paragraphs and inline
  objects over grapheme-cluster indices rather than byte offsets, with half-open binary-searched
  queries, monotonic revisions, and a `TextChange` report so hosts can invalidate only the affected
  cluster range; reuse the existing cluster and line-breaking helpers instead of a second text model.
- Wire the host frame context into the Deep2D path cache: the chart epoch's resource-set and the
  real letterbox physical scale now reach `set_resource_epoch`/`set_camera_scale` from all three
  production paths (chart update, legend page change using the target page, and package swap using
  the candidate epoch). The scale is the actual physical-to-logical ratio rather than the nominal
  window DPI, and a single `effective_scale()` freezes it for path tessellation, text and image
  quads, clip sets and stroke tolerance so witness and geometry cannot disagree.
- Account for vertex-transfer outcomes with six reason categories (content reuse, incremental
  copies, missing or non-copyable previous frame, rejected plan, below copy threshold), recorded
  through a pure predicate so the decision order is locked without a GPU; the startup report now
  prints both the path-cache miss breakdown and the transfer-reason breakdown.
- Add the missing runtime emphasis channel: `ChartAction::Highlight`/`Downplay` match the
  TypeScript/ECharts `dispatchAction` shape, and initial highlight/downplay actions now travel the
  same `apply` path instead of writing emphasis state directly.
- Run a real-window keyboard smoke (`--smoke-chart-keyboard`) that reuses the production key entry
  point across tab focus, focus movement, activation, release and refocus; all six stages committed
  on an RTX 4060 Laptop/Vulkan window with clean scopes and callbacks.
- Add a byte budget and an idle window to the host data-source state machine: the byte budget evicts
  oldest entries alongside the count cap and refuses to cache a single oversized payload, while the
  idle window closes a silent connection into backoff (the synchronous transport contract has no
  observable in-flight window to time out).
- Measure the remaining allocation profiles instead of changing them: the presentation-layer clone of
  a chart display list costs 0.0149 ms versus a 2.09 ms prepare, the flat-view materialization costs
  0.366 ms, chart atlases total about 63 KB, and the forward targets (about 44 bytes per pixel) are
  the only meaningful 2D-only allocation - with `planeless`/`skip_forward_targets` predicates and a
  startup content-profile report recorded, but the frame path left unchanged.

- Add a bounded glyph raster cache wired to real text rasterization with LRU eviction, retry-on-error semantics and a resource revision counter, plus an atlas placement entry that keeps pending copy regions explicit for the GPU upload lane.
- Add chart keyboard accessibility: focus traversal onto legend items, Enter/Space activation through the same dispatch path as the mouse, zoom shortcuts sharing wheel math, escape/modality interlocks, and a semantics tree for screen readers.

- Measure path-tessellation cache residency with an instrumented allocator (payload accounting underestimates real heap by ~6%), prove full vertex duplication between the cache and the 8 MiB CPU shadow, and decompose cold-start overhead into a 0.056 ms attributable cache-write cost with the remainder at the measurement noise floor.
- Add the offline-first host data-source state machine (injected clock and transport, stale/duplicate/cross-source version rejection, bounded ring replay cache, CAS adapter onto the chart runtime) with eleven fixed-clock tests.

- Restructure chart frame memory into per-series arc chunks with a lazily materialized flat display-list view, cutting incremental-update command memory traffic from eight copies to one and preparing 13% faster on the 8x8192 fixture.
- Add vertex-transfer allocation observability and three-scenario byte-budget, old-frame protection and timing baselines; measured data (allocation is 0.1-0.2% of stage cost) rules out ring/arena allocators for now.

- Add persistent row-level emphasis for line charts: markers compose by strength (selected over emphasis over transient hover), survive zoom and same-row hover, stay suppressed while a series is hidden, migrate with row identity on window eviction and clear with scoped downplay actions.

- Add the global chart epoch: document/data/layout/resource-set revisions with a transactional candidate commit so chart content, display list and epoch land in the same presented frame, and failures keep every source stale.
- Add measured text handling for charts: a rasterizer width measure plus binary-search ellipsis fitting for legend labels (icon prefix measured) and per-line tooltip content, replacing character-count truncation.
- Add screen-x inversion and nearest-x/segment picking for cartesian charts with zoom, category/numeric/time axes and cross-series aggregation; segment hits stay series-level while vertex picks keep datum identity.
- Add a mixed-value chunked row store (categories, Chinese text, nulls) with arc-shared row blocks, whole-chunk window eviction and copy-on-write partial shrink, proven by reference-count tests.
- Wire axis tooltip pointer handling to screen-X nearest-datum aggregation with a fixed logical tolerance, preserving source-cell formatting and a bar-only hit-rectangle fallback.
- Re-run the axis-tooltip chart smoke through a real NVIDIA RTX 4060 Laptop/Vulkan window; initial/zoom/reset/tooltip/clear frames presented with clean GPU scopes and callbacks.
- Detect deleted Deep2D path command ids after successful frame preparation, expose bounded `deletions` cache diagnostics, and leave the active cache untouched when a candidate frame is rejected.

- Compile container chrome for every dashboard widget in the content pass: background fill matching the web runtime defaults (hex plus opacity), authored shape borders as inner strokes, per-object reasons and field-level deferrals, and new capability-report coverage counts. Text, charts, bindings, shadows and runtime behavior stay explicitly deferred with publicationReady=false.

- Cache pure row statistics on immutable chart row storage with automatic invalidation on any mutable access; semantic validation reuses cached column finiteness/positivity and string-budget results, cutting repeated full-chart validation from ~4.78 ms to ~0.28 ms median on the 8x8192 fixture.

- Add runtime-package v4 with versioned chart and offline replay payloads: `chart-runtime`/`chart-sim-runtime` resource kinds, envelope identity bound to the resource index, mutual exclusion of chart and deep2d entrypoints, and an optional camera from v4.
- Add `buildChartRuntimePackage` for standalone dynamic-chart packages and wire `PlayerContent::from_package` to rebuild the chart runtime, sim host and display list from a validated package; existing package CLI modes support chart packages without new commands.
- Ship TypeScript-to-native golden fixtures for chart packages (dynamic with replay fixture and static), with real-window smoke evidence for fixed-clock sim commits and interaction sequences.

### Documentation and community

- Lock the first industrial-format corpus and dependency evidence set with reproducible hashes, explicit licensing/build gaps, and profile-specific limits; no candidate is promoted to product support.
- Add offline guides for first startup, core concepts, model import, troubleshooting FAQs and contributions; expand the catalog to 25 articles across six categories.
- Document the platform architecture and correct the 3D generation API examples against the current server adapters.
- Add maintainer responsibilities, a roadmap, development and documentation guides, release notes guidance and a documentation issue form.
- Check article registration, local images, internal links, search and supported Markdown; extend the repository gate to the new governance documents.

### Session recovery

- Stop pending startup session recovery when authentication expires, so late responses cannot restore an invalidated user or schedule another retry.

### Studio rendering and publication checks

- Add a strict runtime-package selection smoke entry to verify coordinate-frame world measurements, authored-camera reset and existing local annotations through the native window handler.

- Native chart data candidates share unchanged dataset rows, isolate mutable snapshots, and move incoming window rows without changing the v1 JSON contract.

- Native Deep2d caches validated path tessellation across staged updates, invalidates on geometry/style/clip changes even without a revision bump, and bounds retained entries with LRU accounting.

- Native Deep2d stages changed path vertices with bounded CPU uploads and copies retained ranges on the GPU, preserving draw batches and the active buffer; diagnostics distinguish uploaded, copied and reused bytes.

- Native chart updates and axis zoom reuse unchanged series paths and hit indexes, retain their resource revisions, and preserve draw-order picking; full-rebuild geometry and real GPU pixel comparisons cover the incremental path.

- Add offline chart simulation with fixed-step TS/Native replay, bounded row windows, source-owned cancellation and retryable data commits; Native chart viewers can load versioned sim fixtures.

- Chart data messages now have a versioned TS/Native schema with chart ownership, revision and budget checks; a shared replay golden covers rolling-window and replacement results, including initial-action row remapping.

- Native charts accept revision-checked dataset batches and bounded append windows, remap retained row selections, and keep old data and hit geometry on failure; unchanged or hidden data can reuse the committed frame.

- Freeze selected dependencies and content-addressed resources for new client publications. Historical retries use protected version records and reject missing or changed bytes; source edits no longer change an old client package.
- Native publications now use server-compiled, window-verified candidates bound to the user and saved scene; expired, reused or cancelled requests cannot publish. Downloads reuse the verified runtime bytes.
- Native measurements use double-precision world coordinates from the package coordinate frame, and resetting the view restores the authored camera; rendering and existing annotation files retain local coordinates.
- Static scene compilation preserves a local coordinate frame in the Native camera, validates geometry precision, and restores world coordinates across origin changes. Publication errors show a summary with an expandable issue list.
- Add a Native ZIP launch command that validates the entire archive before extracting its fixed runtime payload and launching an explicitly selected player.
- Native 2D-only packages now use 64 KiB shadow depth storage instead of 64 MiB and skip 21 unused mesh/shadow pipelines; transitions into 3D rebuild and validate full resources before activation.
- Dashboard rectangle, rounded rectangle and ellipse content now lowers to native vector paths with source/compile/artifact hashes and explicit per-object gaps; incomplete components remain ineligible for publication.

- Added a TypeScript-generated standalone dashboard package golden consumed by Native tests, including atlas preparation and tampered-payload rejection; the package also passed a real Vulkan window smoke.

- Compiled dashboard paths and atlas pixels can now be packaged through a dedicated runtime builder, with a stable empty scene entry and the existing package hashes and validation.

- Native axis tooltip aggregation preserves distinct large integer category IDs instead of merging them through floating-point rounding; regression coverage now checks cross-dataset row order, hidden series and axis isolation.

- Axis tooltips now aggregate visible line, bar and scatter values sharing an X axis, cap entries deterministically, and exclude hidden or invalid logarithmic values.

- Native line-chart point selections and hover now draw token-colored markers at committed source coordinates; markers follow zoom and disappear when their series is hidden.

- Native line charts now pick source data points within eight logical pixels using a frame-owned spatial index, preserving row identity through zoom, visibility changes and dense-line decimation.

- Preserve current draft edits when withdrawing a publication, and prevent delayed withdrawal or deletion responses from changing another open scene.
- Native charts now draw selection, hover and persistent emphasis outlines from committed geometry, preserving clipping and hit targets; selected state is committed only after GPU preparation succeeds.

- Native chart legends now show real text, toggle series visibility and paginate within their reserved band; startup and GPU updates use the same presenter and hit rectangles.

- Bind scene withdrawal and deletion to the captured draft and publication; preserve newer concurrent changes and reject cloud-session operations against a different version even when timestamps match.
- Native ChartIR now renders token-styled datum tooltips inside the canvas, stages hover pixels before committing state, and shares immutable chart data across interaction candidates. The window smoke covers tooltip display and removal.

- Restore historical scene publications in one transaction, reject concurrent draft/version changes, and preserve distinct versions that share a timestamp.
- Upload rasterized Native text through the existing image atlas path. Fix atlas UV interpolation to preserve 1:1 text pixels while clamping cropped regions against neighboring texels.
- Add bounded Native text shaping and RGBA rasterization with COSMIC Text, verified against installed Chinese, Arabic and combining-character fonts.
- Package only explicitly associated scenes, pages, resources, and runtime data; remove the empty-reference project fallback, deduplicate file reads, and verify declared texture and script hashes before delivery.

- Open ChartIR in the existing Native window with pointer selection, wheel zoom and Home reset; stage GPU geometry before committing updated chart state.
- Commit Native chart state, source replacement, geometry and hit indices together; preserve the last frame on failure and route pointer hover/selection through committed data.
- Prepare chart geometry and hit testing as one immutable Native snapshot, retaining original data-row targets through filtering, visibility and zoom.
- Validate Native client archives against the existing runtime-package parser and bind their scene, compiled bytes, object mappings, source assets, and compatibility records before accepting integrity checks.

- Render heatmap cells against category, numeric and logarithmic axes; apply zoom and plot clipping while keeping the full-data color scale stable.
- Render Native Cartesian zoom windows in numeric, logarithmic and category scale space, clip affected series to the plot, and verify GPU zoom/reset output.
- Add a read-only client ZIP verifier with target checks, complete file/hash matching, duplicate-entry detection, bounded reads, and explicit failure exit codes.

- Respect both logarithmic chart axes and independently specified axis bounds in Native Cartesian geometry.
- Apply chart series visibility to Native geometry and keep resource identities stable when other series are hidden or reordered; verify hide/restore with GPU pixel readback.
- Apply Native chart legend visibility and position to plot geometry, releasing hidden legend space and rejecting canvases too small for the selected layout.
- Index every client ZIP payload with its size and SHA-256, add a content hash independent of build time, and reject colliding or unsafe archive paths before delivery.
- Compile DashboardDocument outer frames into the existing retained layout tree, preserve unconsumed component fields, and compare a real compilation fixture with Native layout output.
- Reject unresolved internal DashboardDocument viewports, interaction sources and publication entries before compilation, while preserving valid cross-page references.
- Define DashboardDocument v1 as a complete ApplicationDocument v2 compilation snapshot with an explicit entry page and unambiguous page/widget identities.
- Run Native compatibility checks before publishing. Reuse a one-time prepared package for the first delivery, reject changed content or options, and keep late results from updating a newly opened scene.
- Respect Native chart tooltip enablement, clear transient hover when a series is hidden, and reject out-of-range live chart actions before changing state.
- Keep persistent multi-target chart emphasis separate from hover, including whole-series defaults with per-datum exceptions and validated live updates.
- Initialize Native chart zoom and action state from ChartIR in order, and retain the previous state when a reset candidate fails validation.
- Add a Native ChartIR byte reader with JSON budgets and semantic checks, exposed through `--headless-chart` for validating compiled chart artifacts.
- Block formal Native package downloads when compatibility checks fail or require confirmation. Keep compiler diagnostic ZIPs behind a separate API with explicit diagnostic names and manifest metadata.
- Align Native chart validation with TS for typed series fields, stable identifiers, numeric and logarithmic axes, and heatmap data; share a negative fixture corpus across both readers.
- Preserve ChartIR legend, tooltip, zoom and initial actions in Native decoding; validate interaction references and compare all six series against a shared TypeScript compilation fixture.
- Serialize scene package recovery and builds across same-origin tabs with Web Locks; conflicting requests fail immediately, and retries read the latest persisted attempt before starting.
- Add a strict ChartIR v1 runtime reader that requires complete compiled fields and isolates nested data and interaction state from source mutations.
- Show original-version package records in both publication dialogs, with retry and cancellation controls. Prevent duplicate publication clicks and retain package records across reloads.
- Load the Native export image decoder through a dedicated entry point so compilation does not initialize the full WebGPU renderer module graph.
- Route client-package builds through an App-owned artifact runner and recovery storage: retries resolve the original published snapshot, repeated artifact requests share one attempt, and completed downloads cannot be relabeled as cancelled.
- Check compiled camera mappings as a separate Native capability; missing window evidence or inconsistent compiled/deferred fields blocks the compatibility report.
- Cancelled client-package exports no longer download ZIP files that finish generating after cancellation; late asset results are discarded before packaging.
- Ignore late editor state updates after switching or reopening a scene during publication, and keep the newly opened publication dialog intact.
- Convert scene compilation evidence into object-level compatibility reports, retaining uncompiled fields as blockers. Stopping an in-flight cloud allocation now waits for its Worker identity and shutdown acknowledgement.
- Protect cloud sessions from stale publication requests and late refreshes. Concurrent starts and stops share per-scene coordination, and registry writes run in order.
- Publish the saved scene only after its references pass checks. Publication requests carry that snapshot; conflicting saves or releases return 409, and draft metadata, the published snapshot and history commit together.
- Added a shared scene compatibility report that binds capability evidence to the source, compilation, artifact, fixture and platform. Native publication requires window-level evidence; static compilation alone cannot pass the report.
- Keep publication dialogs open when client package generation fails, while retaining the published snapshot and reporting the separate package failure.
- Keep the latest selection, camera and viewport when delayed Deep synchronization completes; stale overlays no longer force a WebGL fallback.
- Detect duplicate scene object and widget IDs in publication audits, and resolve primitive interaction targets. Added a single-scene audit entry point that uses other scenes only to resolve navigation references.

### Runtime package fixes

- Deep Native client ZIPs now contain a real v3 runtime package, compilation evidence and a hashed compatibility report. Missing runtime evidence keeps the report blocked; the conversionRequired placeholder is removed.
- Client exports preserve ordinary text and resolve signed resource URLs to local package paths while retaining credential redaction.
- Saved GLB compilation preserves alpha-masked materials under opaque model overrides. Combining an alpha mask with model transparency now reports an unsupported conversion instead of silently dropping the mask.
- Saved-scene compilation now writes the selected initial camera into runtime package v3, records a separate camera capability, and keeps uncompiled navigation semantics deferred.
- Native package opening now applies authored cameras and restores legacy defaults when switching back. Full renderer replacements verify offscreen before activating the window surface; unchanged authored cameras preserve the user's live view.
- Native now validates runtime package v3 camera resources and detects camera-only changes. Player camera application remains pending.
- Added TypeScript runtime package v3 with an indexed camera resource; WebGPU prewarm delivers camera and geometry in one commit. Native v3 loading is pending.
- Added a shared versioned scene-camera payload validator and Native view conversion, with a common TypeScript/Rust fixture. Runtime package entrypoint integration remains pending.
- Native camera projection now carries focal scale and near/far planes through rendering, selection, LOD and shadow updates, including scene replacement and resize.
- Native camera state now carries pitch through rendering, picking, LOD and shadow views. Authored camera package integration remains in progress.
- Native LOD now uses the rendered camera direction after focusing away from the world origin, and remains finite when the camera is at the origin.
- Scene compilation now emits validated runtime JSON with separate source, compilation and artifact hashes. Evidence lists scene and object semantics still awaiting runtime integration.
- Added saved-scene GLB compilation with shared geometry, embedded decoded textures, per-instance transforms and author-to-render identity mappings. Publication integration remains in progress.
- Snapshot primitive compilation now uses the editor's seven geometry types, XYZ transforms, linear colors and material opacity. Imported assets and unadapted appearance settings remain explicit conversion errors.
- Returning to the active runtime package now cancels a pending replacement. Cancelled requests report cancellation, and incomplete prewarm candidates cannot commit when an adapter throws an undefined value.

### Documentation

- Rewrote the Chinese and English READMEs around a one-paragraph pitch and a curated feature list; moved the full capability inventory to `docs/capabilities.md` and the vision-AI walkthrough to `docs/vision-quickstart.md`, and tightened the contributing, governance, and security docs.

### Added

- Keep the previous Browser environment alive until its replacement frame succeeds; restore its bindings when frame encoding or submission throws. Added GPU fault-injection coverage and a separate Native Windows IBL/drop candidate.

- Added a shared prefiltered IBL payload for Browser and Native, with bounded validation, same-device replacement and cancellation recovery. Added production GPU coverage for local spot LOD and multi-chunk frame submission; fixed spot frame-uniform ABI sizing.

- Fixed scene-tree double-clicks selecting a neighboring object when the selection toolbar appeared; model and primitive double-clicks now keep the focused object selected.

- Studio Deep now consumes author-selected LOD levels across the runtime package, renderer and residency planner. Selection changes preserve zero/multiple levels without geometry uploads; Native uses the same golden contract. Full meshlet/streaming acceptance remains pending.

- Connected the Studio author grid to Deep's HDR/depth path. Fixed transparent composition reading and writing the same HDR texture when AO is disabled; added production GPU readback and cleanup regression coverage.

- Added display-space spatial antialiasing to Deep WebGPU, with an explicit opt-out for no-AA benchmarks and GPU image/timing probes. Studio editor handles now render in a separate same-device pass; grid and remaining helper coverage are still being integrated.
- Fixed fit-selection actions ignoring primitives in Studio, published views and the standalone scene viewer.

- Studio Deep maps author Bloom strength and threshold to a separate five-level Gaussian path matching the project's Three profile; legacy preview Bloom remains available. Six fixed HDR cases pass GPU readback comparison; full Studio visual acceptance remains pending.
- GPU skinning supports an explicit original-weight mode for author adapters, including fused morph-skin inputs; existing callers retain normalized weights.
- Added GPU deformation history and PBR pose-stream pipeline variants, with fixed skin/morph/fused compute-to-draw readback tests. Studio integration remains in progress.

- Connected Studio vignette and hue/saturation/brightness/contrast to Deep's output stage, and made AO/Bloom enablement follow the author on every frame. Bloom/AO algorithm parity remains pending.
- Added native packet shadow flags and Unlit shading across batching, culling, LOD, shadow invalidation and GPU draws, with Vulkan readback coverage.
- Added MeshBasic/Unlit materials to the Deep browser packet path and connected Deep-specific frame/GPU timing to Studio diagnostics.
- Connected authored Fog/FogExp2 parameters to Deep HDR rendering and added cancellable, frame-boundary shadow-map resizing with GPU retirement.
- Added authored directional shadow camera/PCF parameters and independent object shadow flags to the Deep browser path, with exact GPU shadow allocation checks.
- Added author HDR/panorama backgrounds to the Deep Studio view, using the current decoded textures, independent sky intensity/rotation, and cancellable GPU environment replacement.
- Connected Studio ambient and hemisphere lights to Deep PBR diffuse lighting, including camera-layer filtering and the author's global shadow switch.
- Added strict no-I/O glTF data-URI texture decoding, a retry-safe glTF render-animation runtime with clip selection/loop/once/cross-fade, opt-in bounded frame telemetry, and shared local-light shadow-atlas planning plus atomic GPU resource ownership.
- Added Windows-native real-GPU lifecycle coverage for RenderPacket geometry/instance/texture/sampler/material reuse, device-epoch rebuilds, failure rollback, and Deep2D rectangle clipping.
- Added a Rust-native battery intelligence runtime with independent BatteryMFormer SPM-PINN and SPM-PINO ONNX packages, TwinMoE production routing, online digital-twin assimilation, gated transfer calibration, CLF-CBF shadow projection, and replayable evidence.
- Added eight runnable battery-analysis examples covering isolated public validation, large-capacity engineering cells, right-censored 280 Ah aging, continuous SOC, a 96-cell Pack, and an out-of-domain pulse case.
- Added editable multi-segment battery operating-condition simulation with Rust-native digital-twin initialization, SPM-PINO/TwinMoE routing, SPM conservation fallback, uncertainty, safety-projection evidence, and a primary SOC trajectory.
- Added the DMCSL-1.0 source-available license and a repository governance baseline covering contributions, security, conduct, support, releases, issue and Pull Request templates, dependency updates, and automated policy checks.
- Added a production dependency license gate with exact-version evidence for legacy packages whose npm metadata is incomplete.
- Added direct topology insertion to the 2D editor, including project-topology binding and drag-to-canvas support.

### Changed

- Refresh viewer render and post-processing pixel ratios after display-density changes, retaining adaptive scale and existing WebGPU shadow-resize protection. Visual verification remains pending.

- Kept cancellation effective between HDR preparation and frame-boundary publication, preserving the active environment when a staged replacement is cancelled.
- Kept late HDR loads from overwriting a newer environment or a disposed viewer, and added cancellable chunked conversion of author environment pixels for Deep preparation.
- Preserved MSAA in the WebGL HDR post-processing targets, replaced Deep TAA nearest-history lookup with depth-aware bilinear reconstruction, and added bounded idle-frame convergence without advancing Studio scripts or uploading the scene again.
- Aligned Deep Engine direct PBR lighting with the frozen correlated-Smith reference and removed disabled-feature render-pass work; the frozen 1024 benchmark kept SSIM at 0.949514 while reducing Deep GPU P95 from 0.531456 ms to 0.458752 ms. The competitive GPU threshold remains unmet.
- Made built-in examples a first-class battery data source so the primary SOC/SOH/RUL action remains executable without a production dataset; incompatible task/example pairs now switch to a supported analysis target.
- Expanded battery reports with measured data coverage, weakest-cell Pack aggregation, standard/PINN candidate comparison, and retained PINN physical-identification evidence even when disagreement protection keeps the standard result.
- Added optional image selection, 4:3 cropping, and model/video preview capture for project-resource thumbnails, with failure-safe saving and reload persistence. Project resources now use searchable thumbnail cards matching the public library.
- Optimized models can save and return to their source scene in one action; insertion waits for scene restoration and only consumes successful return requests.
- Added layer context-menu grouping/ungrouping and drag-out behavior, double-click timeline keyframes, selected-frame camera recording, four-decimal parameter displays, and per-segment transitions.
- Anchored 2D/3D panel toggles to workspace boundaries, spaced ViewCube actions evenly, aligned the vision sample runner with page content, and centered AI-assistant mode controls.
- Aligned the branding settings header and scrolling behavior with other secondary pages, and kept the parametric generation action bar reachable at short viewport heights.
- Unified scene object browsing, selection, grouping, and selection sets into one object manager; made the animation timeline movable and resizable; and restored the optimized-model return path.
- Reworked 2D resource categories, compact cards, template-library layout, view-cube actions, and shared workspace grid backgrounds.
- Rebuilt the scene director around explicit camera and object tracks, editable keyframes, shot/navigation workspaces, and a resizable track canvas whose controls keep a stable size.
- Moved RVT conversion options into the model-import flow, made uploaded assets wait for an authoritative ready state before optimize or insert, and kept the object tree visible while import settings are open.
- Added consistent 2D grouping shortcuts, 3D Delete handling, outside-click dismissal for overflow menus, explicit light selection, and larger project-resource and industrial-prefab thumbnails.
- Expanded Covered Misconduct restrictions to every organization and prohibited all use by a restricted organization, including internal use, evaluation, testing, and research.
- Removed the minimum weekly rest-day criterion from Covered Misconduct.
- Incorporated the ILO Declaration on Fundamental Principles and Rights at Work by its formal title, 2022 amendment, protected principles, and official source URL.
- Added unlawful collection of worker or user personal information and underpayment of bonuses or performance compensation to Covered Misconduct, while preserving the project owner's specified worker-and-user protection statement verbatim.

### Removed

- Removed the bundled Node-RED application, runtime launcher, health route, UI, proxy configuration, and dependency tree in favor of the platform's native data connectors.

## 0.1.0 - Unreleased baseline

- Initial development version. Historical work before public release is documented in repository specifications and delivery records.
