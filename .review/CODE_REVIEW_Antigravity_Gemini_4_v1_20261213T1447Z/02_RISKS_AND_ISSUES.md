# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_hand-baked-screenplay-pattern.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z

Findings are ordered strictly from High to Low severity: Risk 1 is **High** (dev-toolchain security and direct backlog contradiction; zero runtime impact), Risks 2-5 are **Medium**, Risk 6 is **Low-Medium**, and Risk 7 is **Low**. Every finding is backed by current repository files, line numbers, and empirical command outputs captured at commit `f4aef1f`.

---

## Risk 1 (High): 14 dev-toolchain vulnerabilities in package-lock.json, no CI audit, and backlog contradiction

**Risk Description/Explanation**

The committed lockfile [package-lock.json](../../package-lock.json) has not been refreshed since 2026-09-03 (`bbabbc00`, HBSP-34) and currently contains **14 dev-toolchain vulnerabilities (1 critical, 4 high, 9 moderate)** according to live `npm audit`, including a critical Windows command-injection flaw in `cross-spawn` and high-severity Windows command-execution and cross-origin middleware flaws in `vite`. Meanwhile, [docs/backlog.md](../../docs/backlog.md) still asserts that `npm audit` reports **0 vulnerabilities** with 0 open risks, and [.github/workflows/ci.yml](../../.github/workflows/ci.yml) runs no `npm audit` check to surface security drift. Importantly, `npm audit --omit=dev` returns **0 vulnerabilities** because the published package has zero runtime dependencies, so downstream consumers of the `.tgz` artefact are unaffected; the exposure sits on developer and CI workstations.

**Evidence Outline**

- Live `npm audit --omit=dev` exited `0` (`found 0 vulnerabilities`).
- Live `npm audit` exited `1` with **14 vulnerabilities (9 moderate, 4 high, 1 critical)** (full advisory table in [ANNEX/METRICS_AND_EVIDENCE.md](ANNEX/METRICS_AND_EVIDENCE.md#4-dependency-audit-and-freshness)):
  - **Critical (1):** `cross-spawn` `7.0.0 - 7.1.0` (`GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` -- Windows command/argument injection; fix available via `npm audit fix`).
  - **High (4):** `vite` `8.0.0 - 8.1.5` (`GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-587h-7wmj-h5pm`, `GHSA-9jrq-w75r-8gcw`, `GHSA-rq7h-c2jc-7f22`), `brace-expansion` `4.0.0 - 5.0.11`, `source-map-js` `1.0.0 - 1.2.1`, and `zod` `<4.6.6` (all fixable via `npm audit fix`).
  - **Moderate (9):** `@vitest/mocker` `<=4.1.11` / `vitest` `4.1.10` / `@vitest/coverage-v8` `4.1.10` (`GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`), `fast-uri` `3.0.0 - 3.1.8`, `qs` `6.7.0 - 6.16.0` (`GHSA-6pq8-jhm2-2vcw`), and `minimatch` `7.0.0 - 11.0.7` via `@stryker-mutator/core` -> `@stryker-mutator/vitest-runner` (**no fix available**).
- [package.json](../../package.json) (lines 70-72) pins `"overrides": { "qs": "^6.16.0" }`, which previously cleared HBSP-34's advisories, but `qs@6.16.0` is now itself affected by `GHSA-6pq8-jhm2-2vcw`.
- **Direct contradiction with [docs/backlog.md](../../docs/backlog.md):** lines 23-24 (`npm audit reports 0 vulnerabilities`), line 352 (`npm audit reports 0 vulnerabilities`), and lines 848-851 (0 outstanding risks) contradict live `npm audit` and also contradict [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) (lines 85-87), which already noted on 2026-12-08: `"The locked install reported 14 advisories including four high and one critical. Dependency decisions remain separate."`
- [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 1-89) contains no `npm audit` step or scheduled dependency-audit workflow.

**Impact Analysis**

- **Developer/CI security:** Running Vitest, Vite, or Stryker on Windows development machines exposes the toolchain to known critical/high command-injection and file-read advisories in `cross-spawn` and `vite`.
- **Portfolio credibility:** A hiring manager or reviewer running `npm ci && npm audit` immediately sees 14 advisories (1 critical, 4 high) directly contradicting the backlog's headline "0 vulnerabilities" claim.
- **Silent drift:** Without an automated audit check in CI (scheduled or PR-level), lockfile security regressions accumulate silently while the repository is resting.

**Refactor Recommendation and Strategy**

1. Record a tracked security/maintenance backlog item in [docs/backlog.md](../../docs/backlog.md) immediately (replacing the stale "0 vulnerabilities" claim with dated evidence).
2. Under an approved maintenance plan, bump `vitest` and `@vitest/coverage-v8` to patched `^4.1.12` (or evaluate `5.x` if breaking changes are acceptable), update `@stryker-mutator/*` to `^10.1.1`, update or remove the `"qs": "^6.16.0"` override in [package.json](../../package.json) (line 71) once `qs` resolves to a patched version, and run `npm audit fix` to clear the 13 fixable advisories.
3. For the remaining unfixable moderate `minimatch` advisory under `@stryker-mutator/core`, either test whether a narrow override is compatible with Stryker or explicitly document the residual dev-only risk and revisit trigger in [docs/backlog.md](../../docs/backlog.md).
4. Add a lightweight scheduled weekly audit workflow (mirroring the portfolio pattern seen in other showcase repositories) or an informational/thresholded `npm audit --audit-level=high` step in [.github/workflows/ci.yml](../../.github/workflows/ci.yml) alongside `npm audit --omit=dev`.

---

## Risk 2 (Medium): False-positive deepEqual, unresolved async nested questions, and unguarded includes

**Risk Description/Explanation**

Three concrete runtime correctness defects exist in the assertion and question-resolution layer, all empirically verified against the compiled `dist/` build:

1. `deepEqual` in [src/util.ts](../../src/util.ts) (lines 36-62) checks `a instanceof Date && b instanceof Date` only when **both** values are `Date`s, then falls through to `Object.keys()` comparison for any other object pair. Because built-in objects such as `Date`, `RegExp`, `Map`, and `Set` have zero enumerable own keys, `deepEqual` returns `true` for completely unrelated values (`new Date(0)` vs `{}`, `/foo/` vs `/bar/`, `new Map([['a', 1]])` vs `new Map([['b', 2]])`, `new Set([1])` vs `new Set([2])`). It also returns `false` for two `Invalid Date` instances (unlike `Object.is(NaN, NaN)`) and overflows the call stack on circular references.
2. `Actor.answer` in [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (lines 94-101) tests `isQuestionLike(answerable)` synchronously without awaiting Promises first. If an async `Question` resolves to another `QuestionLike<T>` (a nested question returned asynchronously), `Actor.answer` resolves to the raw `QuestionStatement` object instead of answering it.
3. `includes` in [src/expectations/expectations.ts](../../src/expectations/expectations.ts) (lines 42-45) branches only on `typeof actual === 'string'` and unconditionally calls `actual.includes(expected)` on the `else` branch. If `actual` is `undefined`, `null`, or another non-array value at runtime (a common case with `Recall.the<string>('missing')` or `LastResponse.header('x-missing')`), `Ensure.that(...)` crashes with an unhandled `TypeError` (`kind: 'error'`) instead of failing cleanly with an `AssertionError` (`kind: 'assertion'`).

**Evidence Outline**

```typescript
// src/util.ts (lines 40-58)
if (a instanceof Date && b instanceof Date) {
  return a.getTime() === b.getTime();
}
if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
  return false;
}
// Falls through to Object.keys() for Date vs {}, RegExp vs RegExp, Map vs Map, Set vs Set
```

```typescript
// src/screenplay/Actor.ts (lines 94-101)
async answer<T>(answerable: Answerable<T>): Promise<T> {
  if (isQuestionLike<Promise<T> | T>(answerable)) {
    return this.answer(answerable.answeredBy(this));
  }
  return answerable;
}
```

```typescript
// src/expectations/expectations.ts (lines 42-46)
export function includes<T>(expected: T): Expectation<string | readonly T[]> {
  return new Expectation(`include ${format(expected)}`, (actual) =>
    typeof actual === 'string' ? actual.includes(String(expected)) : actual.includes(expected),
  );
}
```

- Empirical verification against `dist/index.js` and `dist/util.js` (see [ANNEX/METRICS_AND_EVIDENCE.md](ANNEX/METRICS_AND_EVIDENCE.md#7-empirical-runtime-edge-case-verification)):
  - `deepEqual(new Date(0), {})` -> `true`
  - `deepEqual(/foo/, /bar/)` -> `true`
  - `deepEqual(new Map([['a', 1]]), new Map([['b', 2]]))` -> `true`
  - `deepEqual(new Set([1]), new Set([2]))` -> `true`
  - `deepEqual(new Date(NaN), new Date(NaN))` -> `false`
  - `await actor.answer(Question.about('outer', async () => Question.about('inner', () => 42)))` -> returned the unresolved `QuestionStatement` object instead of `42`.
  - `await actor.attemptsTo(Ensure.that(undefined, includes('x')))` -> threw `TypeError: Cannot read properties of undefined (reading 'includes')` instead of `AssertionError`.
- [spec/tasks-and-questions.spec.ts](../../spec/tasks-and-questions.spec.ts) (lines 64-75) states `'unwraps plain values, promises and nested questions'`, yet lines 71-74 only test a question returning `Promise.resolve(7)` -- never a question returning another question.

**Impact Analysis**

- **False-green assertions:** Tests asserting `Ensure.that(actual, equals(expected))` on `Date`, `RegExp`, `Map`, or `Set` values (or comparing a `Date` to an empty JSON object `{}`) can pass silently when values differ.
- **Broken outcome classification:** `Ensure.that(LastResponse.header('content-type'), includes('json'))` on a missing header produces `Outcome` `kind: 'error'` with a raw `TypeError` stack rather than `kind: 'assertion'` ("Expected undefined to include 'json'").
- **Broken Question composability:** Composing an async `Question` that delegates to another `Question` silently returns the inner question object rather than its resolved value.

**Refactor Recommendation and Strategy**

1. In [src/util.ts](../../src/util.ts), harden `deepEqual`: reject mismatched `Date`/`RegExp`/`Map`/`Set` types (`a instanceof Date || b instanceof Date` check returning `Object.is(a.getTime(), b.getTime())` when both are `Date` and `false` otherwise), handle `RegExp` (`source` + `flags`), `Map`, and `Set` (or explicitly compare prototypes for plain objects), and pass a `WeakMap` / `Set` cycle guard to prevent stack overflow.
2. In [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts), `const resolved = await answerable; if (isQuestionLike(resolved)) return this.answer(resolved.answeredBy(this)); return resolved;` so both sync and async nested questions unwrap cleanly.
3. In [src/expectations/expectations.ts](../../src/expectations/expectations.ts), guard `includes` with `Array.isArray(actual)` before calling `actual.includes(expected)` (returning `false` for non-string, non-array values so `Ensure` raises `AssertionError`), and consider documenting whether array `includes` uses `SameValueZero` or `deepEqual`.
4. Add targeted unit specs in [spec/expectations.spec.ts](../../spec/expectations.spec.ts) and [spec/tasks-and-questions.spec.ts](../../spec/tasks-and-questions.spec.ts) covering every case above.

---

## Risk 3 (Medium): docs/backlog.md and CHANGELOG.md contradict the live repository across multiple delivered PRs

**Risk Description/Explanation**

[docs/backlog.md](../../docs/backlog.md) is the project's canonical source of truth for item status and risks, yet it currently contradicts the live repository state, recent implementation plans, CI configuration, and [CHANGELOG.md](../../CHANGELOG.md) in six concrete ways.

**Evidence Outline**

1. **Security claim contradiction:** [docs/backlog.md](../../docs/backlog.md) (lines 23-24, 352) claims `npm audit` reports **0 vulnerabilities**, contradicting live `npm audit` (14 advisories) and [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) (lines 85-87).
2. **Delivered items missing from backlog:** [docs/implementation-plans/_index.md](../../docs/implementation-plans/_index.md) (lines 16-17) records two implemented items merged to `main` after HBSP-34: `HBSP-35` (PR #58, `9c811af`, 2026-11-07, adding `workflow_dispatch` dry-run to `release.yml`) and `LIFECYCLE-P7-B2` (PR #59 `876c2a6` and PR #60 `6ab0feb`, 2026-12-09, adding Development Workflow rules to `README.md` and plan template). Neither appears anywhere in [docs/backlog.md](../../docs/backlog.md), whose Risk Summary (line 852) still stops at `Resolved: 34 ... HBSP-34 (2026-09-03)`.
3. **Stale header metadata:** [docs/backlog.md](../../docs/backlog.md) (lines 93-94) still reads `**Last Updated:** 2026-08-17` and `**Based on:** release baseline 3560e76` despite Version 20 (2026-09-03) and Version 21 (2026-12-13) at commit `f4aef1f`.
4. **Contradictory Priority prose:** [docs/backlog.md](../../docs/backlog.md) (lines 863-864) under `### HIGH Priority` states `"No provider-first item scores HIGH; execute the promoted MEDIUM sequence below before opening later portfolio phases"`, directly contradicting line 868 (`### MEDIUM Priority: None. HBSP-28..33 are complete`).
5. **Contradictory HBSP-34 mutation CI gating language:** [docs/backlog.md](../../docs/backlog.md) (line 334) leaves `- [x] Add a CI job that runs the lane and uploads the report as an artefact, continue-on-error so it never gates` checked `[x]`, directly contradicting lines 18-21 (`the lane gates: the CI step is deliberately not continue-on-error`), [docs/mutation-testing.md](../../docs/mutation-testing.md) (lines 34-43), and [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 54-80). Meanwhile, [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 64) still names the job `mutation score (informational, no gate)` and [README.md](../../README.md) (line 373) describes `npm run mutate` as `(informational; never gates)` without distinguishing "score never gates, lane does" (contrast [README.md](../../README.md) lines 50-51).
6. **Empty `[Unreleased]` changelog and incomplete `verify` descriptions:** [CHANGELOG.md](../../CHANGELOG.md) (line 8) has an empty `## [Unreleased]` section even though four post-`v0.3.0` PRs landed on `main` (HBSP-34 Stryker lane + `qs` override, `.gitattributes`, HBSP-35 release dry-run, LIFECYCLE-P7-B2 workflow documentation). Separately, [docs/backlog.md](../../docs/backlog.md) (line 121) and [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 37) describe `npm run verify` as `(typecheck + build + vitest)` / `(typecheck + build + test)`, omitting `test:package`.

**Impact Analysis**

- Any engineer or automated session resuming from [docs/backlog.md](../../docs/backlog.md) sees conflicting status claims, misses delivered work (`HBSP-35`, `LIFECYCLE-P7-B2`), and receives an outdated security posture.
- Readers comparing `README.md`, `ci.yml`, `docs/mutation-testing.md`, and `docs/backlog.md` encounter contradictory statements about whether the mutation job gates CI.

**Refactor Recommendation and Strategy**

1. Reconcile [docs/backlog.md](../../docs/backlog.md): update `Last Updated` and `Based on`, add resolved entries for `HBSP-35` and `LIFECYCLE-P7-B2`, annotate line 334 to reflect the post-fix non-`continue-on-error` lane rule, remove the stale line 863-864 sentence, and update the security status to match live `npm audit`.
2. Populate `## [Unreleased]` in [CHANGELOG.md](../../CHANGELOG.md) with the post-`v0.3.0` tooling, CI, and documentation additions.
3. Align the job/step names in [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 37 -> `Verify (typecheck + build + test + package smokes)`, line 64 -> `mutation lane (score informational; job fails on tool error)`) and [README.md](../../README.md) (line 373).

---

## Risk 4 (Medium): 26-point coverage-to-mutation gap, untested public methods, incomplete API canary, and single-variant conformance drift test

**Risk Description/Explanation**

Although live statement coverage is 95.99% (branch 88.57%), the HBSP-34 Stryker mutation baseline (69.57% total score, 235 surviving mutants, 38 uncovered mutants) combined with live v8 uncovered-line output demonstrates that significant non-core surfaces and several exported helpers lack behavioural assertions. In addition, the public-API canary misses 8 of 43 runtime exports, and the conformance kit proves drift detection for only one of its four cases.

**Evidence Outline**

- **Untested public methods (from live `npm run coverage`):**
  - [src/abilities/http/Send.ts](../../src/abilities/http/Send.ts) (15.79% mutation score, 80% stmts): `Send.the(...)` (line 21) and the fallback description `#actor sends an HTTP request` (line 38) are completely uncovered; 6 mutants survive on the line 34 guard alone ([docs/mutation-testing.md](../../docs/mutation-testing.md) lines 97-109).
  - [src/abilities/http/LastResponse.ts](../../src/abilities/http/LastResponse.ts) (66.66% stmts): `LastResponse.header(name)` (lines 32-34) has 0% test coverage.
  - [src/abilities/data/ManageData.ts](../../src/abilities/data/ManageData.ts) (85.71% stmts): `ManageData.using(initial)` (line 20) has 0% test coverage.
  - [src/screenplay/Question.ts](../../src/screenplay/Question.ts) (75% stmts): `Question.isAQuestion` (line 46) and `QuestionStatement.toString()` (line 67) are uncovered.
  - [src/screenplay/AbilityToken.ts](../../src/screenplay/AbilityToken.ts) (83.33% stmts): `AbilityToken.toString()` (line 24) is uncovered.
  - [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (97.05% stmts): `formatDuration` seconds formatting (`ms >= 1000`, line 21) is uncovered.
  - [src/util.ts](../../src/util.ts) (38.82% mutation score, 75% stmts, 71.42% branch): `format` Date/circular paths (lines 20, 26) and `deepEqual` Date, array, and object key-length branches (lines 41, 47-50, 57) are completely uncovered -- directly enabling Risk 2.
- **Incomplete public-API canary:** [spec/public-api.spec.ts](../../spec/public-api.spec.ts) (lines 25-68, 87-89) asserts 15 Calculator exports + 20 documented exports = 35 symbols and sets the count floor to 35, whereas `dist/index.js` exports **43** runtime symbols. All 8 default-stage functions (`actorCalled`, `actorInTheSpotlight`, `assign`, `engage`, `resetDefaultStage`, `sceneStarts`, `sceneFinishes`, `testRunFinishes`) are absent from `documentedSurface`, so accidentally deleting any of them still passes the canary (`42 >= 35`).
- **Conformance kit coverage and drift gaps:** [src/conformance/ProviderConformance.ts](../../src/conformance/ProviderConformance.ts) (66.42% mutation score, 91 survivors -- the single largest survivor cluster) checks flat sibling activities only (no nested `Task` execution), never tests `scene:starts` preserving `extension` despite `ConformanceScenario.start(extension?)` (line 73), and does not assert `events[1].actor` or `events[5].outcome.status === 'success'` in `activitiesRunInOrderWithExactlyOnceLifecycle` (lines 205-225). [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts) (lines 25-40) tests only one non-conforming variant (`continueAfterFailure`), leaving isolation, missing-ability diagnostics, async question resolution, and native extension survival without negative-control proofs.
- **Untested verdict/release scripts (already recorded as unpromoted candidate `HBSP-C1`):** [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) and [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) have no automated negative-control tests proving they reject malformed tags, missing changelog sections, or unintended packed files ([docs/backlog.md](../../docs/backlog.md) lines 886-895).

**Impact Analysis**

- Regressions in `Send.the`, `LastResponse.header`, `ManageData.using`, `util.ts`, default-stage exports, or conformance assertions could slip past `npm run verify` despite 95.99% statement coverage.
- Because `ProviderConformance.ts` is the portfolio's cross-provider contract oracle, unverified assertions in the kit risk silently passing a non-conforming consumer adapter.

**Refactor Recommendation and Strategy**

1. If promoted by the owner, close the highest-value behavioural gaps first (do not chase 100% mutation mechanically): add focused unit tests for `util.ts` (aligned with Risk 2), `Send.ts` (`Send.a` description, `Send.the`, Question-backed request fallback), `LastResponse.header`, `ManageData.using`, `Question.isAQuestion`, and `formatDuration >= 1000ms`.
2. Add the 8 default-stage functions to `documentedSurface` in [spec/public-api.spec.ts](../../spec/public-api.spec.ts) and add `RunStatus` to [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts) (after exporting it under Risk 5).
3. Add focused negative-control variants in [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts) for shared memory leakage, missing-ability diagnostic omission, and dropped `ExecutionExtension`, and extend `ProviderConformance.ts` to assert actor identity and `scene:starts` extension survival.
4. Promote `HBSP-C1` to add fast negative-control tests for [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) and [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs).

---

## Risk 5 (Medium): Missing RunStatus barrel export, non-public sample files leaked into release tarball, and release/CI hardening gaps

**Risk Description/Explanation**

Four packaging and pipeline gaps affect the library's public distribution boundary and release automation:

1. **Missing package-root type export (`RunStatus`):** [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (line 36) defines `export type RunStatus = 'passed' | 'failed' | 'empty'`, and both [CHANGELOG.md](../../CHANGELOG.md) (line 58) and [docs/backlog.md](../../docs/backlog.md) (line 823) announce `RunStatus` as a new public type, yet [src/reporting/index.ts](../../src/reporting/index.ts) (line 2) fails to re-export it. Consumers cannot import `RunStatus` from `'hand-baked-screenplay-pattern'`.
2. **Non-public sample fixture and source maps shipped in `.tgz`:** Both [README.md](../../README.md) (lines 346-347) and [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (lines 4-5) state that the sample module is not part of the public API, yet [tsconfig.json](../../tsconfig.json) compiles `src/sample/sampleReport.ts` into `dist/sample/` and `dist/cjs/sample/`, [package.json](../../package.json) (line 22) packs all of `dist`, and [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) (line 119) permits any path starting with `dist/`. As a result, the published tarball ships **320 files** (395.7 KB unpacked), including 7 `dist/**/sample/sampleReport.*` files and 135 `.map` files.
3. **Over-scoped write permissions and incomplete tag verification in `release.yml`:** Unlike [.github/workflows/pages.yml](../../.github/workflows/pages.yml) (which isolates `build` as read-only and grants write permissions only to `deploy`), [.github/workflows/release.yml](../../.github/workflows/release.yml) (lines 19-23) puts `permissions: contents: write` on the single `release` job even during `workflow_dispatch` dry-runs. In addition, [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) (line 16) checks only `changelog.includes('## [' + manifest.version + ']')`, omitting the release date and `[x.y.z]` compare-link checks documented in [docs/releasing.md](../../docs/releasing.md) (lines 30-31).
4. **Floating GitHub Actions major tags:** All three workflows ([.github/workflows/ci.yml](../../.github/workflows/ci.yml), [.github/workflows/pages.yml](../../.github/workflows/pages.yml), [.github/workflows/release.yml](../../.github/workflows/release.yml)) reference `actions/checkout@v5`, `actions/setup-node@v5`, `actions/upload-artifact@v7`, `actions/upload-pages-artifact@v5`, and `actions/deploy-pages@v5` by mutable major tag rather than full commit SHA.

**Evidence Outline**

- [src/reporting/index.ts](../../src/reporting/index.ts) (lines 1-3):
  ```typescript
  export { buildReport } from './ReportModel.js';
  export type { ActivityReport, RunReport, SceneReport } from './ReportModel.js';
  export { renderHtml } from './renderHtml.js';
  ```
- Live `npm pack --dry-run --ignore-scripts --json`: `EntryCount: 320`, `Size: 77522`, `UnpackedSize: 395681`, containing 7 sample files (`dist/sample/sampleReport.{js,d.ts,js.map,d.ts.map}` and `dist/cjs/sample/sampleReport.{js,d.ts,js.map}`), 135 `.map` files, 90 `.js` files, 90 `.d.ts` files, `dist/cjs/package.json`, and 4 top-level files.
- [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) (lines 117-120):
  ```javascript
  const unexpectedFiles = packed.files
    .map(({ path }) => path)
    .filter((path) => !path.startsWith('dist/') && !intendedTopLevelFiles.has(path));
  ```
- [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) (lines 147-152) also overwrites `esmFixture/package.json` right after `installPackedArtifact`, erasing the installed `dependencies` field (imports still resolve via `node_modules/`, so tests pass, but the fixture manifest no longer records the dependency).
- [.github/workflows/release.yml](../../.github/workflows/release.yml) (lines 22-23, 38, 54) and [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) (lines 16-18).

**Impact Analysis**

- TypeScript consumers trying to type a helper around `RunReport['status']` via `import type { RunStatus } from 'hand-baked-screenplay-pattern'` fail compilation despite changelog documentation promising the type.
- Shipping `dist/sample/**` bloats the tarball and blurs the public/internal boundary; granting `contents: write` on dry-run dispatch weakens least-privilege CI hygiene.
- Mutable Action tags create a modest supply-chain exposure, especially in `release.yml` where `contents: write` creates immutable release artefacts.

**Refactor Recommendation and Strategy**

1. Re-export `RunStatus` from [src/reporting/index.ts](../../src/reporting/index.ts) (additive, non-breaking) and assert it in [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts).
2. Exclude `src/sample/**` from [tsconfig.json](../../tsconfig.json) and [tsconfig.cjs.json](../../tsconfig.cjs.json) (building `src/sample/` into a separate non-packaged directory or via a dedicated `tsconfig.sample.json` for `report:sample`), and reject `dist/sample/` and `dist/cjs/sample/` inside [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs). Also pass `"type": "module"` into `installPackedArtifact` rather than overwriting `package.json` after `npm install`.
3. Split [.github/workflows/release.yml](../../.github/workflows/release.yml) into a read-only `verify-and-pack` job (uploading the tarball/checksum as a workflow artefact) and a tag-only `publish` job holding `contents: write`, mirroring [.github/workflows/pages.yml](../../.github/workflows/pages.yml). Strengthen [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) to check `## [X.Y.Z] - YYYY-MM-DD` and the `[X.Y.Z]:` compare link.
4. Pin GitHub Actions across all three workflows to full commit SHAs with version comments.

---

## Risk 6 (Low-Medium): Reporting crash-truth inconsistency, falsy empty-string mismatch, and sample-report anti-patterns

**Risk Description/Explanation**

Three smaller but concrete runtime/reporting inconsistencies reduce diagnostic precision and undermine the library's own teaching examples:

1. **Passing scene containing a failed interrupted activity:** In [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (lines 175-184), when `scene:finishes` arrives with `Outcome.successful()` while an activity is still open on an actor's stack (for example from a mis-wired manual facade or unawaited promise), `interruptOpenActivities` marks the activity as `failure` (`interrupted`), yet line 180 leaves `currentScene.outcome = event.outcome` (`success`). The resulting `RunReport` reports `succeeded: 1, failed: 0, status: 'passed'` ("All scenes passed") while rendering a red failed step inside the scene.
2. **Mismatched activity vs scene error for `throw ''`:** In [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (line 87), `attemptsTo` wraps a non-`Error` throw via `new Error(String(error))` instead of delegating to `Outcome.fromError(error)`. When an activity throws `''` inside `scene(...)`, `activity:fails` carries `new Error('')` (empty message), whereas `scene.ts` (line 39) uses `Outcome.fromError('')` (`'a falsy value was thrown (empty string)'`). Consequently, [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (lines 96-101) sees two different messages and renders both a scene-level error block and a blank `<div class="error-message"></div>` on the activity.
3. **Sample report contradicts CGX-02 and CGX-03 guidance:** [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (line 108) constructs `Cast.whereEveryoneCan(ManageData.usingAnEmptyStore())` for two actors (`Ada` and `Bob`, lines 115-133) -- the exact shared-mutable-ability anti-pattern that [src/screenplay/Cast.ts](../../src/screenplay/Cast.ts) (lines 19-25) and [README.md](../../README.md) (line 119) warn against -- and line 83 calls `Outcome.from(error)` inside a `catch` block instead of `Outcome.fromError(error)`.

**Evidence Outline**

- Empirical verification against `dist/index.js`:
  - `buildReport` on `scene:starts -> activity:starts -> scene:finishes(success) -> test-run:finishes` returned `{"sceneStatus":"success","actStatus":"failure","succeeded":1,"failed":0}`.
  - `scene(..., () => actorCalled('Ada').attemptsTo(Interaction.where(..., () => { throw ''; })))` rendered `["<div class=\"error-message\">a falsy value was thrown (empty string)</div>","<div class=\"error-message\"></div>"]`.
- [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (lines 83, 108):
  ```typescript
  // line 83
  stage.sceneFinishes(name, Outcome.from(error));
  // line 108
  Cast.whereEveryoneCan(ManageData.usingAnEmptyStore()),
  ```
- Also note [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (line 171) uses `Outcome.from(event.error)` where `Outcome.fromError(event.error)` is more explicit, and [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (lines 96-101) deduplicates scene vs activity errors solely by message string (so an activity `AssertionError('boom')` without stack can suppress a distinct scene `Error('boom')` carrying a stack).

**Impact Analysis**

- A manual facade consumer with an unawaited activity sees a green summary banner ("All scenes passed") alongside a red failed activity row.
- Visitors inspecting [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) as a reference usage example copy two patterns the library's own JSDoc advises against.

**Refactor Recommendation and Strategy**

1. In [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts), return a boolean from `interruptOpenActivities` indicating whether any open activity was interrupted; if `true` and `event.outcome.status === 'success'`, promote the scene's outcome to a failure (or explicitly document the precedence rule if caller-supplied `scene:finishes` must always win).
2. In [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (line 87), normalise caught non-`Error` values using `Outcome.fromError(error)` (extracting its `.error`) so activity and scene error messages always agree, and switch [src/reporting/ReportModel.ts](../../src/reporting/ReportModel.ts) (line 171) to `Outcome.fromError(event.error)`.
3. In [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts), switch line 108 to `Cast.whereEachActorCan(() => [ManageData.usingAnEmptyStore()])` and line 83 to `Outcome.fromError(error)`.

---

## Risk 7 (Low): Configuration, HTML accessibility, JSDoc accuracy, and repository hygiene polish

**Risk Description/Explanation**

Several low-impact configuration, accessibility, and documentation polish items exist across the codebase and repository:

- **Deprecated CJS module resolution and `@types/node` floor skew:** [tsconfig.cjs.json](../../tsconfig.cjs.json) (line 5) uses `"moduleResolution": "Node"` (legacy `node10` semantics deprecated in TypeScript 5.x), and [package.json](../../package.json) (line 65) pins `"@types/node": "^22.10.0"` against `"engines": { "node": ">=20" }` (line 60), allowing Node 22-only type APIs to compile cleanly even though the library supports Node 20.
- **HTML report accessibility and defensive formatting:** [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (line 106) emits `<button class="toggle" aria-expanded="true">` without `type="button"` or `aria-label` (exposing only the triangle glyph as the accessible name), attaches the click listener to `<header class="scene-header">` rather than the button (lines 166-167), renders `1 scenes` when `total === 1` (line 211), and `formatTimestamp` (line 26) throws `RangeError` if given a non-finite timestamp.
- **Minor JSDoc inaccuracy:** [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (line 60) documents `theActorInTheSpotlight()` as returning "the actor who most recently performed an activity", whereas line 55 actually sets `actorInSpotlight` inside `stage.actor(name)` (the actor most recently called upon, not necessarily the one who most recently called `attemptsTo`).
- **Crew exception propagation (recorded design trade-off):** [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (lines 76-81) notifies crew members synchronously in a loop without `try/catch`; a throwing crew member skips remaining crew and can mask an activity error. This was previously raised as a question in Codex GPT-5 v1 and intentionally left unpromoted ([docs/backlog.md](../../docs/backlog.md) line 757); it is noted here for completeness only.
- **Stale remote branches:** `git branch -r` shows 13 merged/historical remote branches on `origin` (for example `worklist/hbsp-28..33`, `chore/add-gitattributes`, `feat/hbsp-mutation-testing`, `codex/lifecycle-p7-b2*`).

**Evidence Outline**

- [tsconfig.cjs.json](../../tsconfig.cjs.json) (line 5), [package.json](../../package.json) (lines 60, 65).
- [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (lines 25-27, 106, 166-176, 211).
- [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (lines 49-69, 76-81).
- `git branch -a` captured during fact-gathering (13 non-`main` remote refs).

**Impact Analysis**

- None of these items breaks `npm run verify` or consumer runtime behaviour today, but fixing the HTML toggle label and `Stage` JSDoc improves accessibility and teaching precision, and aligning `@types/node` to `^20` (or keeping Node 20 in the CI matrix as the runtime guard) prevents accidental Node 22-only imports.

**Refactor Recommendation and Strategy**

1. Add `type="button"` and `aria-label="Toggle scene details"` to the toggle button in [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (line 106), guard `Number.isFinite(ms)` in `formatTimestamp` (line 26), and singularise `1 scene` (line 211).
2. Update the JSDoc on [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (line 60) to "Returns the actor most recently called upon on this stage."
3. Evaluate migrating [tsconfig.cjs.json](../../tsconfig.cjs.json) to `"module": "Node16"` / `"moduleResolution": "Node16"` (or keeping current CJS emission verified) and align `@types/node` with the `>=20` floor at the next dependency refresh.
4. Prune merged remote branches on `origin` during routine repository housekeeping.

---

## Dependency, Security, and Licence Pass

- **Lockfile freshness:** [package-lock.json](../../package-lock.json) was last updated on 2026-09-03 (`bbabbc00`). All 6 direct devDependencies have newer versions available (`npm outdated`: `vitest` and `@vitest/coverage-v8` `4.1.10 -> 4.1.12` wanted / `5.1.2` latest; `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` `10.0.0 -> 10.1.1`; `@types/node` `22.19.20 -> 22.20.8` wanted / `26.6.12` latest; `typescript` `5.9.3 -> 7.0.2` latest). None are abandoned.
- **Vulnerability audit:**
  - `npm audit --omit=dev`: **0 vulnerabilities** (confirmed empirically; zero runtime dependencies).
  - `npm audit`: **14 dev-toolchain vulnerabilities (1 critical, 4 high, 9 moderate)** -- full breakdown in Risk 1 and [ANNEX/METRICS_AND_EVIDENCE.md](ANNEX/METRICS_AND_EVIDENCE.md#4-dependency-audit-and-freshness).
- **Secrets and credential hygiene:** Pattern scan via `git grep` across tracked source, specs, scripts, workflows, and docs found **0 committed secrets, API tokens, or private keys**. Workflows use only built-in `GITHUB_TOKEN` (`github.token`) with no custom secrets.
- **Injection and unsafe-input surfaces:**
  - HTML rendering ([src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) lines 9-16): `escapeHtml` escapes `&`, `<`, `>`, `"`, and `'` across all dynamic text (`scene.name`, `activity.actor`, `activity.description`, `outcome.error.message`, `outcome.error.stack`), verified by [spec/render-html.spec.ts](../../spec/render-html.spec.ts) (lines 131-144, 200-217). Inline `<script>` interpolates no dynamic values.
  - Shell/process execution: [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) uses `spawnSync` with argument arrays (no `shell: true`), avoiding shell injection. [.github/workflows/release.yml](../../.github/workflows/release.yml) quotes `github.ref_name` and `steps.pack.outputs.package_file`; tag triggers match `'v*.*.*'` and are verified against `package.json` `version` before `gh release create`.
- **Licence:** Declared as `Apache-2.0` in [package.json](../../package.json) (line 58), backed by the full Apache License 2.0 text in [LICENSE](../../LICENSE) (lines 1-202), and linked from [README.md](../../README.md) (line 415). Note: [LICENSE](../../LICENSE) (line 190) still contains the boilerplate appendix template `Copyright [yyyy] [name of copyright owner]` (standard unmodified Apache-2.0 text, legally valid; harmless).

## Recorded Owner Questions (Unattended Review)

Because this review ran unattended, no implementation or policy decision was taken; the following four questions are recorded for explicit owner triage:

1. **Dev-toolchain advisories and Stryker `minimatch` (Risk 1):** Should a maintenance item be promoted to clear the 13 fixable dev advisories (including critical `cross-spawn`, high `vite`, and the stale `qs: ^6.16.0` override), how should the remaining unfixable moderate `minimatch` advisory under `@stryker-mutator/core` be handled (accept as documented dev-only risk vs test override), and should CI add a scheduled or PR-level `npm audit` check?
2. **Backlog and changelog reconciliation while resting (Risk 3):** Should [docs/backlog.md](../../docs/backlog.md) and [CHANGELOG.md](../../CHANGELOG.md) `[Unreleased]` be reconciled now to reflect `HBSP-35`, `LIFECYCLE-P7-B2`, current dates, and live `npm audit` state, or held until the next promoted code cycle?
3. **Next patch/minor release scope (Risks 2, 5, 6):** Should the `RunStatus` barrel export, `dist/sample/**` exclusion from `.tgz`, `deepEqual` / `Actor.answer` / `includes` fixes, and `sampleReport.ts` alignment be batched into a promoted `v0.3.1` maintenance slice?
4. **Selective mutation remediation and `HBSP-C1` (Risk 4):** Given that under-tested `util.ts` (38.82% mutation score) directly masked the `deepEqual` defect and `Send.ts` sits at 15.79%, should selective assertion hardening plus `HBSP-C1` (verdict-script negative controls) be promoted?

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_hand-baked-screenplay-pattern.md)
