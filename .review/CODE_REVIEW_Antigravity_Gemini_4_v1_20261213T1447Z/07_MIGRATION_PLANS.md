# Migration Plans

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Metrics and Evidence Annex ->](ANNEX/METRICS_AND_EVIDENCE.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T14:47Z

Per the single-repository template customisation rules, the three plans below are scoped honestly to what `hand-baked-screenplay-pattern` actually contains: contract/backlog single-source governance, local reproducibility (with an explicit `N/A` rationale for Docker Compose), and GitHub Actions CI/CD hardening. No changes are made by this review; every substantive plan requires explicit owner approval before implementation.

## 1. Single Source of Truth for Features

Because this repository is a TypeScript runtime library (no Gherkin `.feature` directory), its "single source of truth" problem centres on keeping three authoritative surfaces aligned: **public API exports**, **cross-provider conformance semantics**, and **project governance records (`docs/backlog.md` + `CHANGELOG.md`)**.

- **Export every documented public type and value from `src/index.ts`:** Add `RunStatus` to [src/reporting/index.ts](../../src/reporting/index.ts) (line 2) so package-root exports match [CHANGELOG.md](../../CHANGELOG.md) (line 58) and [docs/backlog.md](../../docs/backlog.md) (line 823).
- **Make [spec/public-api.spec.ts](../../spec/public-api.spec.ts) cover 100% of package-root runtime exports:** Add the 8 unguarded default-stage functions (`actorCalled`, `actorInTheSpotlight`, `assign`, `engage`, `resetDefaultStage`, `sceneStarts`, `sceneFinishes`, `testRunFinishes`) to `documentedSurface` so the canary floor equals all 43 runtime exports rather than 35, and assert `RunStatus` in [spec/public-api.types.spec.ts](../../spec/public-api.types.spec.ts).
- **Separate public library compilation from Pages sample compilation:** Move `src/sample/sampleReport.ts` out of [tsconfig.json](../../tsconfig.json) and [tsconfig.cjs.json](../../tsconfig.cjs.json) into a dedicated `tsconfig.sample.json` (emitting to a non-packaged directory such as `dist-sample/` or running via build step), and add an explicit `dist/sample/` rejection check to [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs).
- **Reconcile [docs/backlog.md](../../docs/backlog.md) with [docs/implementation-plans/_index.md](../../docs/implementation-plans/_index.md) and live tooling:** Record delivered `HBSP-35` (PR #58) and `LIFECYCLE-P7-B2` (PRs #59-#60), update `Last Updated` and `Based on` (lines 93-94), fix stale HIGH-priority prose (lines 863-864), annotate HBSP-34 AC line 334, and replace the stale "0 vulnerabilities" claim with a tracked dev-toolchain security risk item.
- **Maintain `CHANGELOG.md` `[Unreleased]` on every merged PR:** Record post-`v0.3.0` changes (HBSP-34 mutation lane, `.gitattributes`, HBSP-35 release dry-run, LIFECYCLE-P7-B2 workflow documentation) under `## [Unreleased]` so release notes stay accurate without retrospective archaeology.
- **Strengthen the cross-provider conformance oracle:** Expand [spec/provider-conformance.spec.ts](../../spec/provider-conformance.spec.ts) with negative-control fixtures for memory isolation, missing-ability diagnostics, and dropped `ExecutionExtension` so `ProviderConformance.ts` remains a verified source of truth for downstream providers.

## 2. Docker Compose for Local Development

**N/A for a containerised SUT stack -- this project is a zero-runtime-dependency TypeScript library with no database, backend service, or browser dependency; adding Docker Compose for local development would violate KISS and YAGNI.** Instead, local reproducibility depends on deterministic Node-version parity, clean-room packaging checks, and lockfile hygiene:

- **Keep local development Docker-free:** Running `npm ci && npm run verify` takes under 20 seconds locally on plain Node (`v24.18.0` verified: 6.58s Vitest + clean-room ESM/CJS pack-install smokes) and needs zero containers or network access after install.
- **Pin Node floor alignment between `@types/node`, `engines`, and CI:** Align `"@types/node"` in [package.json](../../package.json) (line 65, currently `^22.10.0`) with `"engines": { "node": ">=20" }` (line 60) -- or document clearly that Node 20 CI verification is the runtime compatibility backstop -- so contributors on Node 20 cannot be surprised by Node 22-only types.
- **Keep clean-room package fixtures faithful to real installs:** Update [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) (lines 49-67, 146-152) to pass `type: 'module'` into `installPackedArtifact` before `npm install` rather than overwriting `package.json` afterwards, preserving the installed `dependencies` record in the ESM fixture.
- **Document the Node >= 22 boundary for mutation testing consistently:** [docs/mutation-testing.md](../../docs/mutation-testing.md) (lines 20-22) already explains that Stryker requires Node `>=22` while the package supports Node `>=20`; cross-reference that note in [README.md](../../README.md) (line 373) so Node 20 contributors know why `npm run mutate` requires Node 22+.
- **Add negative-control tests for local packaging and release scripts (`HBSP-C1`):** Create fast, offline Vitest specs (using temporary fixtures in `os.tmpdir()`) proving [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) and [scripts/test-packed-package.mjs](../../scripts/test-packed-package.mjs) fail with non-zero exit codes on mismatched tags, absent changelog sections, or unintended packed files.
- **Maintain deterministic line endings and clean teardowns:** Retain [.gitattributes](../../.gitattributes) (`eol=lf`) and `os.tmpdir()` `afterEach`/`finally` cleanup so Windows and Linux contributors obtain byte-identical builds and sample reports.

## 3. GitHub Actions/Workflow

Current status on `main` (`f4aef1f`): all three workflows are active and green -- **CI** (`49120091348`, Node 20/22/24 verify + Node 20 coverage + Node 24 Stryker mutation lane), **Pages** (`49120091369`, split build/deploy publishing the deterministic sample), and **Release** (`42398269263`, `workflow_dispatch` dry-run on `main`; `32057409492` published `v0.3.0`). Hardening plan:

- **Add dependency audit visibility to CI:** Add a scheduled weekly dependency-audit workflow (or an explicit `npm audit --omit=dev` gate plus an informational/thresholded `npm audit --audit-level=high` job in [.github/workflows/ci.yml](../../.github/workflows/ci.yml)) so lockfile advisories cannot accumulate silently for months while resting.
- **Split [.github/workflows/release.yml](../../.github/workflows/release.yml) into least-privilege jobs:** Mirror [.github/workflows/pages.yml](../../.github/workflows/pages.yml) by running `verify-and-pack` with read-only `contents: read` (uploading the `.tgz` and `.sha256` as workflow artefacts) and gating a separate `publish` job holding `contents: write` strictly on `startsWith(github.ref, 'refs/tags/v') && github.event_name == 'push'`.
- **Harden release tag and changelog validation:** Extend [scripts/verify-release-tag.mjs](../../scripts/verify-release-tag.mjs) to enforce SemVer format on `vX.Y.Z`, match `## [X.Y.Z] - YYYY-MM-DD`, and confirm the `[X.Y.Z]:` compare link in [CHANGELOG.md](../../CHANGELOG.md), matching the four-point contract in [docs/releasing.md](../../docs/releasing.md) (lines 29-34).
- **Pin all GitHub Actions to full commit SHAs:** Replace mutable major tags (`actions/checkout@v5`, `actions/setup-node@v5`, `actions/upload-artifact@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`) across `ci.yml`, `pages.yml`, and `release.yml` with pinned 40-character commit SHAs annotated with version comments.
- **Clarify CI job and step labels to match actual behaviour:** Update [.github/workflows/ci.yml](../../.github/workflows/ci.yml) line 37 to `Verify (typecheck + build + test + package smokes)` and line 64 to `mutation lane (score informational; job fails on tool error)` so the GitHub UI reflects the exact gating semantics documented in [docs/mutation-testing.md](../../docs/mutation-testing.md) (lines 24-43).
- **Keep Pages and release workflows free of duplicate builds where practical:** In [.github/workflows/pages.yml](../../.github/workflows/pages.yml) (lines 42-46), `npm run verify` already builds `dist/` before `npm run report:sample` triggers `npm run build` a second time; invoking `node scripts/generate-sample-report.mjs` directly (or keeping `report:sample` standalone for local callers) trims redundant CI compile time without weakening verification.

---

[<- Previous: Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1447Z.md) | [Next: Metrics and Evidence Annex ->](ANNEX/METRICS_AND_EVIDENCE.md)
