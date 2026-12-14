# Annex: Metrics and Evidence

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [<- Previous: Migration Plans](../07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z
**Commit inspected:** `f4aef1fceaada7610644425fcab71c1b1c1bb5b5` (`main`)
**Local environment:** Windows, Node.js `v24.18.0`, npm `11.16.0`

## 1. Validation Command Ledger

| Command | Executed | Result | Observed Evidence |
|---|---|---|---|
| `npm run verify` | Yes | **PASSED** (exit 0) | `tsc -p tsconfig.spec.json` clean; ESM + CJS builds clean; Vitest 18 files / 128 tests passed in 6.58s; packed `.tgz` (320 files) passed clean-room ESM and CommonJS runtime and strict `tsc` smokes |
| `npm run coverage` | Yes | **PASSED** (exit 0) | 18 files / 128 tests passed in 7.99s; 95.99% stmts, 88.57% branch, 97.50% funcs, 96.24% lines |
| `npm audit --omit=dev` | Yes | **PASSED** (exit 0) | `found 0 vulnerabilities` (zero runtime dependencies) |
| `npm audit` | Yes | **FAILED** (exit 1) | `14 vulnerabilities (9 moderate, 4 high, 1 critical)` in dev toolchain |
| `npm pack --dry-run --ignore-scripts --json` | Yes | **PASSED** (exit 0) | `hand-baked-screenplay-pattern-0.3.0.tgz`, 77,522 bytes packed / 395,681 bytes unpacked, 320 files |
| `npm outdated` | Yes | **RAN** | All 6 direct devDependencies have newer versions available |
| `npm run mutate` | **No** | Not run locally | Lightweight validation scope (~6 min Stryker run); reviewed `stryker.config.json`, `docs/mutation-testing.md` (2026-09-03 baseline), and recent green CI runs on `main` |

## 2. Live Vitest v8 Coverage Breakdown

Captured from `npm run coverage` at commit `f4aef1f`:

| File / Module | Stmts | Branch | Funcs | Lines | Uncovered Lines |
|---|---|---|---|---|---|
| **All files** | **95.99%** | **88.57%** | **97.50%** | **96.24%** | -- |
| `src/util.ts` | 75.00% | 71.42% | 75.00% | 77.41% | 20, 26, 41, 47-50, 57 |
| `src/abilities/data/ManageData.ts` | 85.71% | 100.00% | 100.00% | 85.71% | 20 (`ManageData.using`) |
| `src/abilities/http/LastResponse.ts` | 66.66% | 100.00% | 83.33% | 66.66% | 32-34 (`LastResponse.header`) |
| `src/abilities/http/Send.ts` | 80.00% | 83.33% | 100.00% | 80.00% | 21 (`Send.the`), 38 (fallback description) |
| `src/conformance/ProviderConformance.ts` | 100.00% | 82.35% | 100.00% | 100.00% | 120-178 (branch paths) |
| `src/crew/ConsoleReporter.ts` | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/crew/HtmlReporter.ts` | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/errors/*` (all 3 classes) | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/expectations/*` (all 3 files) | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/reporting/ReportModel.ts` | 98.27% | 89.47% | 100.00% | 100.00% | 169, 198-199 |
| `src/reporting/renderHtml.ts` | 97.05% | 96.15% | 100.00% | 96.87% | 21 (`formatDuration >= 1000`) |
| `src/sample/sampleReport.ts` | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/scene/scene.ts` | 100.00% | 100.00% | 100.00% | 100.00% | -- |
| `src/screenplay/AbilityToken.ts` | 83.33% | 100.00% | 80.00% | 83.33% | 24 (`toString`) |
| `src/screenplay/Actor.ts` | 100.00% | 90.00% | 100.00% | 100.00% | 87 (non-Error catch branch) |
| `src/screenplay/Question.ts` | 75.00% | 100.00% | 83.33% | 75.00% | 46 (`isAQuestion`), 67 (`toString`) |
| Other `src/screenplay/*` (`Ability`, `Cast`, `Interaction`, `Outcome`, `Stage`, `Task`) | 100.00% | 100.00% | 100.00% | 100.00% | -- |

## 3. Stryker Mutation Baseline vs Statement Coverage (Recorded 2026-09-03)

Source: [docs/mutation-testing.md](../../../docs/mutation-testing.md) (lines 45-94); `src/**/index.ts` and `src/sample/**` excluded per [stryker.config.json](../../../stryker.config.json) (lines 16-20):

| Area | Mutation Score | Reading |
|---|---|---|
| **Overall (total)** | **69.57%** (72.64% covered) | 620 killed, 235 survived, 38 uncovered, 4 timeouts, 0 errors (CI run: 69.12%) |
| `scene.ts`, `ConsoleReporter.ts`, `Ability.ts`, `Cast.ts`, `Interaction.ts`, `Task.ts`, `Expectation.ts` | 100.00% | Core primitives genuinely pinned by assertions |
| `Actor.ts` / `Outcome.ts` | 97.14% / 93.75% | High behavioural assertion density |
| `ProviderConformance.ts` | 66.42% | 91 survivors -- largest single concentration; only 1 drift-detection fixture |
| `renderHtml.ts` | 57.02% | Large surface; formatting/DOM details loosely asserted |
| `util.ts` | 38.82% | Uncovered branches masked `deepEqual` false-positive defect |
| `ConfigurationError.ts`, `LogicError.ts` | 33.33% | Constructed in tests, but error `name`/prototype properties unasserted |
| `Send.ts` | **15.79%** | 14 survivors (6 on line 34 guard alone); `Send.the` and fallback uncovered |

## 4. Dependency Audit and Freshness

Lockfile [package-lock.json](../../../package-lock.json) last updated: `2026-09-03` (`bbabbc00`).

### Live `npm audit` Advisories (Dev Toolchain Only; `npm audit --omit=dev` = 0)

| Package | Vulnerable Range | Severity | Advisories (GHSA) | Fix Status |
|---|---|---|---|---|
| `cross-spawn` | `7.0.0 - 7.1.0` | **Critical** | `GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` | `npm audit fix` |
| `vite` | `8.0.0 - 8.1.5` | **High** | `GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-587h-7wmj-h5pm`, `GHSA-9jrq-w75r-8gcw`, `GHSA-rq7h-c2jc-7f22` | `npm audit fix` |
| `brace-expansion` | `4.0.0 - 5.0.11` | **High** | `GHSA-q2hr-2g5m-vwhr`, `GHSA-qhr7-859c-m2p7`, `GHSA-6j4f-fj2g-mc7p` | `npm audit fix` |
| `source-map-js` | `1.0.0 - 1.2.1` | **High** | `GHSA-68fv-2mgg-jv7q` | `npm audit fix` |
| `zod` | `<4.6.6` | **High** | `GHSA-mrhx-c7xc-m3w5` | `npm audit fix` |
| `@vitest/mocker` (`vitest`, `@vitest/coverage-v8`) | `<=4.1.11` (`4.1.10`) | Moderate (3 entries) | `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8` | `npm audit fix` |
| `fast-uri` | `3.0.0 - 3.1.8` | Moderate | `GHSA-hrr3-gc8f-f4qj`, `GHSA-w74x-v6f9-j3xg`, `GHSA-xhq7-xmqj-769h`, `GHSA-wjr9-j795-jxcr`, `GHSA-333x-w4r6-6crp` | `npm audit fix` |
| `qs` (`typed-rest-client`) | `6.7.0 - 6.16.0` | Moderate (2 entries) | `GHSA-6pq8-jhm2-2vcw` (via `package.json` override `"qs": "^6.16.0"`) | `npm audit fix` |
| `minimatch` (`@stryker-mutator/core`, `@stryker-mutator/vitest-runner`) | `7.0.0 - 11.0.7` | Moderate (3 entries) | `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` | **No fix available** |

### Live `npm outdated` Direct DevDependencies

| Package | Current | Wanted | Latest |
|---|---|---|---|
| `@stryker-mutator/core` | `10.0.0` | `10.1.1` | `10.1.1` |
| `@stryker-mutator/vitest-runner` | `10.0.0` | `10.1.1` | `10.1.1` |
| `@types/node` | `22.19.20` | `22.20.8` | `26.6.12` |
| `@vitest/coverage-v8` | `4.1.10` | `4.1.12` | `5.1.2` |
| `typescript` | `5.9.3` | `5.9.3` | `7.0.2` |
| `vitest` | `4.1.10` | `4.1.12` | `5.1.2` |

## 5. Packed Tarball Inventory (`npm pack --dry-run --ignore-scripts`)

- **Archive:** `hand-baked-screenplay-pattern-0.3.0.tgz` (77,522 bytes packed; 395,681 bytes unpacked; **320 files**)
- **Composition:**
  - Top-level metadata/docs (4): `CHANGELOG.md`, `LICENSE`, `README.md`, `package.json`
  - CJS module marker (1): `dist/cjs/package.json`
  - JavaScript files (90), TypeScript declarations (90), source/declaration maps (135)
- **Non-public sample fixture files leaked into `.tgz` (7 files):**
  - `dist/sample/sampleReport.js`, `dist/sample/sampleReport.js.map`, `dist/sample/sampleReport.d.ts`, `dist/sample/sampleReport.d.ts.map`
  - `dist/cjs/sample/sampleReport.js`, `dist/cjs/sample/sampleReport.js.map`, `dist/cjs/sample/sampleReport.d.ts`

## 6. Public Runtime Export Audit (43 Exported vs 35 Guarded)

- **Exported by `dist/index.js` (43):** `Ability`, `AbilityBinding`, `AbilityToken`, `Actor`, `AssertionError`, `Cast`, `ConfigurationError`, `ConsoleReporter`, `Ensure`, `Expectation`, `HtmlReporter`, `Interaction`, `LastResponse`, `LogicError`, `MakeRequests`, `ManageData`, `Outcome`, `Question`, `Recall`, `Remember`, `Send`, `Stage`, `Task`, `actorCalled`, `actorInTheSpotlight`, `assign`, `buildReport`, `engage`, `equals`, `includes`, `isGreaterThan`, `isLessThan`, `isNot`, `isPresent`, `isQuestionLike`, `providerConformanceCases`, `renderHtml`, `resetDefaultStage`, `runProviderConformance`, `scene`, `sceneFinishes`, `sceneStarts`, `testRunFinishes`.
- **Omitted from [spec/public-api.spec.ts](../../../spec/public-api.spec.ts) (8):** `actorCalled`, `actorInTheSpotlight`, `assign`, `engage`, `resetDefaultStage`, `sceneStarts`, `sceneFinishes`, `testRunFinishes`.
- **Documented public type omitted from [src/reporting/index.ts](../../../src/reporting/index.ts) (1):** `RunStatus`.

## 7. Empirical Runtime Edge-Case Verification

Executed read-only against compiled `dist/index.js` and `dist/util.js` on Node `v24.18.0`:

```text
deepEqual(new Date(0), {})                            => true   (false positive)
deepEqual(/foo/, /bar/)                               => true   (false positive)
deepEqual(new Map([['a',1]]), new Map([['b',2]]))     => true   (false positive)
deepEqual(new Set([1]), new Set([2]))                 => true   (false positive)
deepEqual(new Date(NaN), new Date(NaN))               => false  (inconsistent with Object.is(NaN, NaN))
format(new Error('x'))                                => '{}'
actor.answer(Question.about('outer', async () => innerQ))
                                                      => object (unresolved inner QuestionStatement)
Ensure.that(undefined, includes('x'))                 => TypeError: Cannot read properties of undefined (reading 'includes')
scene + actor throwing ''                             => 2 error divs: ["a falsy value was thrown (empty string)", ""]
buildReport([scene:starts, activity:starts, scene:finishes(success), test-run:finishes])
                                                      => {"sceneStatus":"success","actStatus":"failure","succeeded":1,"failed":0}
```

## 8. Remote GitHub State Verified (Read-Only)

- **Tags (`git ls-remote --tags origin`):** `v0.1.0` (`a138aa87`), `v0.2.0` (`8ecd282a`), `v0.3.0` (`3560e76e`).
- **Releases (`gh release list`):** `v0.3.0` (Latest, 2026-08-17), `v0.2.0` (2026-07-27), `v0.1.0` (2026-06-11).
- **Open PRs (`gh pr list --state open`):** None prior to this review PR.
- **Latest workflow runs on `main` (`gh run list`):** CI `49120091348` (`success`, 2026-12-13), Pages `49120091369` (`success`, 2026-12-13); Release dry-run `42398269263` (`success`, 2026-11-07 per `docs/implementation-plans/2026-11-07_release-workflow-no-runs-resolution.md`).

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md)
