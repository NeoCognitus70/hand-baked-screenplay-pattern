# Architecture Assessment

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z

This section evaluates `hand-baked-screenplay-pattern` against the seven architectural pillars specified by the review template, highlighting concrete alignments and evidence-backed gaps.

## Test Pyramid

- **Alignment:** The suite forms a textbook inverted-cost pyramid suited to a dependency-free library:
  - **Unit layer (fast, isolated, numerous):** ~115 tests across `actor`, `tasks-and-questions`, `expectations`, `outcome`, `report-model`, `render-html`, `html-reporter`, `console-reporter`, `stage-and-cast`, `portable-contracts`, `event-extensions`, `public-api`, and `public-api.types` run in under 0.5s of test execution time (6.58s total Vitest wall time including transform).
  - **Integration / contract layer (medium):** Real filesystem writer tests against `os.tmpdir()` ([spec/html-reporter-fs.spec.ts](../../spec/html-reporter-fs.spec.ts)), end-to-end public-API reporting ([spec/reporting-e2e.spec.ts](../../spec/reporting-e2e.spec.ts)), deterministic sample verification ([spec/sample-report.spec.ts](../../spec/sample-report.spec.ts)), and cross-provider conformance ([spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts)).
  - **Packaging E2E layer (clean-room consumer smokes):** [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) packs the real `.tgz` and installs it into isolated ESM and CommonJS fixtures for runtime and strict `tsc` checks.
- **Gaps:** The bottom unit layer omits direct unit specs for [src/util.ts](../../src/util.ts), `Send.ts` formatting/aliases, `LastResponse.header`, `ManageData.using`, and negative-control tests for the two verdict scripts (`HBSP-C1`).

## SOLID Principles

- **Single Responsibility Principle (SRP):**
  - *Alignment:* Exceptionally clean module boundaries -- `Stage` manages cast, actor cache, spotlight, and event stamping; `ReportModel` folds events purely; `renderHtml` escapes and renders HTML purely; `HtmlReporter` handles buffering and injectable file output; `ConsoleReporter` handles live activity lines only.
  - *Gap:* [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) lives inside `src/` and is compiled into `dist/` alongside library code despite being a Pages-only fixture, leaking 7 non-public files into the release tarball.
- **Open/Closed Principle (OCP):**
  - *Alignment:* New `Ability` subclasses, `AbilityToken<T>` bindings, `QuestionLike<T>` implementations, `Expectation<T>` factories, `StageCrewMember` observers, and `ExecutionExtension` envelopes all extend the library without modifying `Actor`, `Stage`, or existing reporters.
  - *Gap:* `deepEqual` in [src/util.ts](../../src/util.ts) (lines 36-62) handles only `Date` and `Array` specially before assuming all other objects are plain key-value records, silently miscomparing `RegExp`, `Map`, `Set`, and `Date` vs `{}`.
- **Liskov Substitution Principle (LSP):**
  - *Alignment:* `Task` and `Interaction` both honour `Activity`, `Question<T>` honours `QuestionLike<T>`, `HandBakedConformanceProvider` and `MinimalConformanceProvider` substitute cleanly behind `ConformanceProvider`, and `InMemoryHttpClient` substitutes cleanly for a `fetch`-backed `HttpClient`.
  - *Gap:* `Actor.answer` ([src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) lines 94-101) breaks substitution between a synchronous `Question<QuestionLike<T>>` (which unwraps recursively) and an asynchronous `Question<Promise<QuestionLike<T>>>` (which returns the inner question unresolved).
- **Interface Segregation Principle (ISP):**
  - *Alignment:* [src/screenplay/capabilities.ts](../../src/screenplay/capabilities.ts) splits `Actor` into four focused interfaces (`PerformsActivities`, `UsesAbilities`, `AnswersQuestions`, `CanHaveAbilities<Returned>`). `QuestionBody` receives only `AnswersQuestions & UsesAbilities` (cannot perform activities), `InteractionBody` receives `UsesAbilities & AnswersQuestions`, and `Activity.performAs` receives `ActivityActor` (cannot mutate abilities via `whoCan`).
  - *Gap:* None significant; ISP is one of the strongest architectural achievements in the codebase.
- **Dependency Inversion Principle (DIP):**
  - *Alignment:* High-level interactions (`Send`) and questions (`LastResponse`) depend on `MakeRequests`, which depends on the abstract `HttpClient` interface; `Stage` depends on the injectable `now: () => number` clock and `StageCrewMember` interface; `HtmlReporter` depends on the injectable `ReportWriter` function type, confining `node:fs` to the default writer.
  - *Gap:* `Actor.whoCan` ([src/screenplay/Actor.ts](../../src/screenplay/Actor.ts) line 47) uses `instanceof AbilityBinding`, tying token registration to a concrete class identity (safe under single-module consumption; minor dual-package hazard if a consumer ever mixes ESM and CJS imports in one process).

## KISS (Keep It Simple, Stupid)

- **Alignment:** The entire runtime library is ~37 small TypeScript files (~1,400 lines total) with zero external runtime dependencies, no decorators, no reflection metadata, no custom DI container, and straightforward `for`/`try`/`catch` async loops.
- **Alignment:** [planning/static-html-reporting.md](../../planning/static-html-reporting.md) and [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) resist templating engines and multi-file dashboards in favour of one self-contained HTML string with inline CSS/JS.
- **Gap:** None significant -- simplicity is preserved cleanly even after adding portable tokens, extensions, and conformance cases.

## YAGNI (You Aren't Gonna Need It)

- **Alignment:** [docs/adr/0001-provider-selection-boundary.md](../../docs/adr/0001-provider-selection-boundary.md) explicitly rejects speculative hot-switching, universal execution effects, Cypress-to-Promise converters, Serenity-grade multi-file dashboards, and Python/C# JavaScript bridges.
- **Alignment:** [docs/backlog.md](../../docs/backlog.md) keeps mutation-score remediation, `HBSP-C1`, and future consumer migrations unpromoted until explicitly authorised by the owner.
- **Gap:** Packaging 135 `.map` files and 7 `dist/sample/**` fixture files into the release tarball ships artefacts consumers do not need for the package-root API (Risk 5).

## REST + OpenAPI

- **Alignment:** This repository is a client-side Screenplay library, not a REST server, so OpenAPI schemas are **N/A** here. The demo HTTP ability ([src/abilities/http/HttpClient.ts](../../src/abilities/http/HttpClient.ts)) cleanly models transport-agnostic `HttpMethod`, `HttpRequest`, `HttpResponse<Body>`, and `HttpClient` without coupling to `fetch`, `axios`, or Playwright.
- **Gaps:** `LastResponse.header(name)` ([src/abilities/http/LastResponse.ts](../../src/abilities/http/LastResponse.ts) lines 28-36) is documented as case-sensitive (whereas HTTP header names are case-insensitive per RFC 9110) and currently has 0% test coverage; `Ensure.that(LastResponse.header(...), includes(...))` throws `TypeError` on missing headers (Risk 2).

## ISTQB Strategies

- **Equivalence Partitioning:** Applied well in [spec/outcome.spec.ts](../../spec/outcome.spec.ts) (assertion error, plain error, non-Error string, absence of error, falsy throws) and [spec/report-model.spec.ts](../../spec/report-model.spec.ts) (normal, empty, terminal-only, malformed/orphan, interrupted, overlapping). *Gap:* `deepEqual` and `includes` lack partitions for built-in object types (`Date`, `RegExp`, `Map`, `Set`) and nullish actuals.
- **Boundary Value Analysis:** Applied in [spec/report-model.spec.ts](../../spec/report-model.spec.ts) (non-monotonic clock flooring at `0ms`, zero-scene `empty` boundary). *Gap:* `formatDuration` in [src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) (lines 19-22) has a boundary at `1000ms` (`ms < 1000` vs seconds) that is never tested; `isGreaterThan` / `isLessThan` in [spec/expectations.spec.ts](../../spec/expectations.spec.ts) never test the equal boundary (`10 > 10` / `10 < 10` failing).
- **Decision Table Testing:** Partially applied in [spec/report-model.spec.ts](../../spec/report-model.spec.ts) across scene/activity termination combinations. *Gap:* the combination `(scene:finishes = success, open activity still on stack)` was not tested and exposes Risk 6 (scene stays `passed` while its activity becomes `interrupted`).
- **State Transition Testing:** Applied cleanly for `Stage` spotlight transitions, `HtmlReporter` multi-run buffer clearing ([spec/html-reporter.spec.ts](../../spec/html-reporter.spec.ts) lines 65-91), and `Actor.attemptsTo` stop-on-failure transitions. *Gap:* `HtmlReporter` buffer-preservation on a throwing `ReportWriter` ([src/crew/HtmlReporter.ts](../../src/crew/HtmlReporter.ts) lines 88-90) is documented in comments but has no explicit test proving events survive a failed write.
- **Use Case Testing:** Well demonstrated by [spec/example.screenplay.spec.ts](../../spec/example.screenplay.spec.ts), [spec/reporting-e2e.spec.ts](../../spec/reporting-e2e.spec.ts), and [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts).

## Pedagogical Comments

- **Alignment:** JSDoc comments across `src/` explain **why**, not merely **what** -- standout examples include `Cast.whereEveryoneCan` vs `whereEachActorCan` ([src/screenplay/Cast.ts](../../src/screenplay/Cast.ts) lines 16-45), `Outcome.from` vs `Outcome.fromError` ([src/screenplay/Outcome.ts](../../src/screenplay/Outcome.ts) lines 22-41), `ConsoleReporter` intentional scope boundary ([src/crew/ConsoleReporter.ts](../../src/crew/ConsoleReporter.ts) lines 8-12), `renderHtml` OS dark-mode colour-scheme comment ([src/reporting/renderHtml.ts](../../src/reporting/renderHtml.ts) lines 118-122), and the `.github/workflows/ci.yml` rationale on why the mutation lane does not use `continue-on-error` (lines 47-62).
- **Gaps:** Minor drift in [src/screenplay/Stage.ts](../../src/screenplay/Stage.ts) (line 60, spotlight JSDoc inaccuracy), [src/sample/sampleReport.ts](../../src/sample/sampleReport.ts) (lines 83 and 108 contradicting the library's own `Outcome.fromError` and `Cast.whereEachActorCan` guidance), and [docs/backlog.md](../../docs/backlog.md) (contradictions catalogued in Risk 3).

---

[<- Previous: Recommendations](05_RECOMMENDATIONS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)
