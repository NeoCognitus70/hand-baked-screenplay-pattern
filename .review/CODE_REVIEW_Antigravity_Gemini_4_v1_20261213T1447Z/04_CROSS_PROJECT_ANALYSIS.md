# Cross-Project Analysis

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z

Because `hand-baked-screenplay-pattern` is a single-project repository, this section analyses cross-cutting consistency across the seams inside the repository -- core library source (`src/`), Vitest suite (`spec/`), conformance kit (`src/conformance/`), packaging and release scripts (`scripts/`), GitHub Actions workflows (`.github/workflows/`), and documentation (`README.md`, `CHANGELOG.md`, `docs/`) -- plus its documented compatibility boundary with the sibling consumer `calculator-screenplay-bdd`.

## 1. Tool-Agnostic Tests

- **Framework-neutral conformance core:** [src/conformance/ProviderConformance.ts](../../src/conformance/ProviderConformance.ts) (lines 1-341) imports zero test-runner packages (no Vitest, Jest, or Cucumber), letting consumers run `providerConformanceCases` or `runProviderConformance(...)` under Vitest, Node's built-in test runner, or standalone scripts.
- **Runner-agnostic scene helper:** [src/scene/scene.ts](../../src/scene/scene.ts) (lines 28-42) and the raw `Stage` facade (`sceneStarts`, `sceneFinishes`, `testRunFinishes`) impose no Vitest or Cucumber hook coupling, allowing callers to bind lifecycle boundaries to any runner.
- **Transport-agnostic HTTP ability:** [src/abilities/http/MakeRequests.ts](../../src/abilities/http/MakeRequests.ts) depends solely on the structural [HttpClient](../../src/abilities/http/HttpClient.ts) (lines 30-32) contract, so `Send` and `LastResponse` work identically over `InMemoryHttpClient`, `fetch`, or Playwright's request context.
- **Clear non-goal boundary:** [docs/adr/0001-provider-selection-boundary.md](../../docs/adr/0001-provider-selection-boundary.md) (lines 45-58) explicitly rejects forcing Promise-native code to masquerade as `Cypress.Chainable` or synchronous runners, keeping tool-agnosticism truthful rather than leaky.

## 2. Code-Agnostic Tests

- **N/A for executable Gherkin specs:** This repository is a TypeScript Screenplay runtime library rather than a BDD Gherkin feature suite, so its own test files in `spec/` are TypeScript Vitest specs rather than language-neutral `.feature` files.
- **Executable semantic contract for TypeScript providers:** Within TypeScript, [src/conformance/ProviderConformance.ts](../../src/conformance/ProviderConformance.ts) decouples semantic cases from concrete provider classes via `ConformanceProvider`, `ConformanceScenario`, `ConformanceActor`, and `ConformanceEvent`.
- **Intentional TypeScript boundary:** [docs/adr/0001-provider-selection-boundary.md](../../docs/adr/0001-provider-selection-boundary.md) (lines 53-54) explicitly excludes JavaScript bridges for Python or C# Screenplay implementations; cross-language parity remains unpromoted by owner decision ([docs/backlog.md](../../docs/backlog.md) lines 873-875).

## 3. Single Source of Truth

- **Strong compatibility freeze for Calculator consumer:** [docs/compatibility.md](../../docs/compatibility.md) aligns with [spec/public-api.spec.ts](../../spec/public-api.spec.ts) and [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts) to freeze the 15 runtime exports and 5 types consumed by `calculator-screenplay-bdd`, which now consumes immutable `v0.3.0` rather than a sibling checkout.
- **Single deterministic source for Pages sample:** [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) is both gated by [spec/sample-report.spec.ts](../../spec/sample-report.spec.ts) and executed by [scripts/generate-sample-report.mjs](../../scripts/generate-sample-report.mjs) in [.github/workflows/pages.yml](../../.github/workflows/pages.yml), ensuring the published sample matches the tested generator byte for byte.
- **Broken single source of truth for project status:** [docs/backlog.md](../../docs/backlog.md) claims to be the canonical source of truth (lines 107-108), yet contradicts [docs/implementation-plans/_index.md](../../docs/implementation-plans/_index.md) (omitting `HBSP-35` and `LIFECYCLE-P7-B2`), contradicts [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) and live `npm audit` on vulnerabilities (0 claimed vs 14 actual), and contradicts [.github/workflows/ci.yml](../../.github/workflows/ci.yml) on `continue-on-error` (line 334).
- **Incomplete public-export truth:** [src/reporting/index.ts](../../src/reporting/index.ts) (line 2) omits `RunStatus` despite [CHANGELOG.md](../../CHANGELOG.md) (line 58) listing it, and [spec/public-api.spec.ts](../../spec/public-api.spec.ts) omits 8 of 43 runtime exports (the default-stage functions).

## 4. API Contract Compliance

- **N/A for OpenAPI/REST server endpoints:** This repository ships no HTTP server or OpenAPI specification; its HTTP layer is a minimal client-side demo ability (`MakeRequests`, `Send`, `LastResponse`, `HttpClient`).
- **Typed HTTP transport boundary:** [src/abilities/http/HttpClient.ts](../../src/abilities/http/HttpClient.ts) (lines 4-32) defines `HttpMethod`, `HttpRequest`, `HttpResponse<Body>`, and `HttpClient` cleanly, and [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts) (lines 45-61) enforces the exact shape expected by REST consumers.
- **Header case-sensitivity and test gap:** [src/abilities/http/LastResponse.ts](../../src/abilities/http/LastResponse.ts) (lines 28-36) documents that `LastResponse.header(name)` performs a case-sensitive lookup on `headers[name]` (a pragmatic minimal choice, though real HTTP headers are case-insensitive), and this method currently has 0% test coverage.
- **Assertion safety gap on HTTP/data lookups:** Calling `Ensure.that(LastResponse.header('x-missing'), includes('json'))` hits the unguarded `actual.includes` defect in [src/expectations/expectations.ts](../../src/expectations/expectations.ts) (line 44), throwing `TypeError` instead of `AssertionError`.

## 5. Screenplay Parity

- **Dual registration parity (classes vs portable tokens):** [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (lines 45-73) and [src/screenplay/Question.ts](../../src/screenplay/Question.ts) (lines 14-52) support both concrete `Ability`/`Question` subclasses and structural `AbilityToken<T>`/`QuestionLike<T>` contracts side by side, verified in [spec/portable-contracts.spec.ts](../../spec/portable-contracts.spec.ts).
- **Proven cross-provider parity on 4 core behaviours:** [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts) executes the identical four `providerConformanceCases` against both [spec/support/HandBakedConformanceProvider.ts](../../spec/support/HandBakedConformanceProvider.ts) and [spec/support/MinimalConformanceProvider.ts](../../spec/support/MinimalConformanceProvider.ts), proving that the contract does not depend on hand-baked internal classes.
- **Parity gaps in the conformance kit:** The kit currently exercises flat sibling activities only (no nested `Task` delegation), does not assert `scene:starts` extension survival, and proves drift detection against only one broken behaviour (`continueAfterFailure`), leaving 91 surviving mutants in [src/conformance/ProviderConformance.ts](../../src/conformance/ProviderConformance.ts).
- **Internal sample parity drift:** [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (lines 83, 108) lags behind CGX-02 (`Cast.whereEachActorCan`) and CGX-03 (`Outcome.fromError`) adopted across the rest of the codebase.

## 6. Batch File Design

- **N/A - No Windows `.bat` or PowerShell `.ps1` batch scripts exist in this repository;** build, clean, sample generation, release verification, and clean-room packaging automation are implemented as cross-platform Node `.mjs` scripts under `scripts/`.
- **Safe, dependency-free Node scripts:** [scripts/clean-dist.mjs](../../scripts/clean-dist.mjs) guards `basename(distributionDirectory) === 'dist'` before recursive deletion; [scripts/write-cjs-package.mjs](../../scripts/write-cjs-package.mjs) emits `dist/cjs/package.json`; and [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) isolates all fixtures in `os.tmpdir()` with `finally` cleanup and argument-array `spawnSync` calls (no `shell: true`).
- **Script hardening gaps (`HBSP-C1` and manifest checks):** Neither [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) nor [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) has negative-control tests; `verify-release-tag.mjs` (line 16) does not validate changelog date or compare links; and `test-packed-package.mjs` (lines 119, 148-152) whitelists all `dist/` entries (allowing `dist/sample/**` through) and overwrites `esmFixture/package.json` after `npm install`.

## 7. Documentation Alignment

- **Pedagogical guides match current runtime API:** [docs/01-screenplay-flow.md](../../docs/01-screenplay-flow.md) through [docs/05-provider-conformance-kit.md](../../docs/05-provider-conformance-kit.md), [docs/adr/0001-provider-selection-boundary.md](../../docs/adr/0001-provider-selection-boundary.md), [docs/compatibility.md](../../docs/compatibility.md), and [docs/mutation-testing.md](../../docs/mutation-testing.md) accurately reflect v0.3.0 and HBSP-34 architecture.
- **Backlog and changelog drift from `main`:** [docs/backlog.md](../../docs/backlog.md) contradicts live `npm audit`, omits delivered `HBSP-35` and `LIFECYCLE-P7-B2`, carries stale `2026-08-17` headers and contradictory HIGH-priority prose, and marks the removed `continue-on-error` mutation CI criterion complete; [CHANGELOG.md](../../CHANGELOG.md) `[Unreleased]` is empty despite four post-v0.3.0 PRs.
- **Cross-file wording discrepancies on gating and verify:** [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 64) and [README.md](../../README.md) (line 373) still imply the mutation job never gates (contradicting [docs/mutation-testing.md](../../docs/mutation-testing.md) lines 24-43 and [README.md](../../README.md) lines 50-51), and both [docs/backlog.md](../../docs/backlog.md) (line 121) and [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 37) omit `test:package` from `npm run verify` step descriptions.
- **Minor JSDoc inaccuracy:** [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (line 60) describes spotlight tracking as "most recently performed an activity" instead of "most recently called upon via `actor(name)`".

## 8. Logging Alignment

- **Clean event-driven decoupling:** Actors and activities never call `console.log` directly; every execution event flows through [Stage.announce](../../src/screenplay/Stage.ts) (lines 76-81) to registered `StageCrewMember`s (`ConsoleReporter` and `HtmlReporter`).
- **Clear scope split between reporters:** [src/crew/ConsoleReporter.ts](../../src/crew/ConsoleReporter.ts) logs only `activity:*` events to an injectable sink (defaulting to `console.log`), while [src/crew/HtmlReporter.ts](../../src/crew/HtmlReporter.ts) buffers all six `DomainEvent` variants and renders on `test-run:finishes`, clearing its buffer only after a successful write.
- **Extensible without polluting built-in logs:** [spec/event-extensions.spec.ts](../../spec/event-extensions.spec.ts) (lines 122-164) proves that both `ConsoleReporter` and `HtmlReporter` safely ignore unknown `ExecutionExtension` payloads without leaking provider-internal fields.
- **Minor error-normalisation drift:** [src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) (line 87) wraps non-`Error` throws using `new Error(String(error))` instead of `Outcome.fromError(error)`, causing `ConsoleReporter` and `HtmlReporter` activity rows to show an empty message on `throw ''` while `scene(...)` produces `'a falsy value was thrown (empty string)'`.

## 9. Test Coverage Metrics

- **Vitest suite execution (live):** 18 spec files / 128 tests passed in 6.58s, plus 2 clean-room packed-package fixture suites (ESM + CommonJS runtime and strict TypeScript compilation) inside `npm run verify`.
- **v8 code coverage (live):** **95.99% statements / 88.57% branches / 97.50% functions / 96.24% lines** -- core `src/crew/`, `src/errors/`, `src/expectations/`, `src/scene/`, and `src/sample/` all sit at 100% statement coverage.
- **Mutation quality vs coverage gap (2026-09-03 baseline):** **69.57% total mutation score** (72.64% covered; 620 killed, 235 survived, 38 uncovered, 4 timeouts, 0 errors), revealing a 26-point gap concentrated in `Send.ts` (15.79%), `Error` subclasses (33.33%), `util.ts` (38.82%), `renderHtml.ts` (57.02%), and `ProviderConformance.ts` (66.42%, 91 survivors).
- **Specific zero-coverage public entry points:** `LastResponse.header` (lines 32-34), `ManageData.using` (line 20), `Send.the` (line 21), `Send.describe` fallback (line 38), `Question.isAQuestion` (line 46), `AbilityToken.toString` (line 24), `renderHtml` `formatDuration >= 1000ms` (line 21), and `util.ts` array/Date/key-length paths (lines 20, 26, 41, 47-50, 57). Full breakdown in [ANNEX/METRICS_AND_EVIDENCE.md](ANNEX/METRICS_AND_EVIDENCE.md).

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_hand-baked-screenplay-pattern.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
