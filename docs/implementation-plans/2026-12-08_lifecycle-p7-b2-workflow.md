---
version: 1
created: 2026-12-08T20:35Z
updated: 2026-12-08T20:39Z
project: hand-baked-screenplay-pattern
type: implementation-plan
item: LIFECYCLE-P7-B2
status: in-progress
approved: "2026-12-08"
approved-by: project owner
merge-authority: owner
delivered: in-progress
language: en-GB
---

# Hand-Baked Screenplay development workflow

## Goal and scope

A contributor with one checkout must be able to find the current decision,
verify a change and identify the next permitted action. Keep the existing
project status, specifications, pins, CI and product behaviour. This approval
covers documentation only. It does not reopen product work.

The library is resting. Check [compatibility](../compatibility.md),
the [provider decision](../adr/0001-provider-selection-boundary.md) and
the [conformance kit](../05-provider-conformance-kit.md). Keep provider
selection and consumer migrations separate.

## Design and order

1. Commit this local edition and its [index](_index.md) before implementation.
   Preserve earlier rows and creation evidence.
2. Add Development Workflow to the [README](../../README.md). Link the
   [backlog](../backlog.md), decisions, checks and handover evidence. Keep
   local rules there to preserve the existing order of authority for gates.
3. Adapt the [plan template](../templates/implementation-plan.template.md).
   Explain exemptions, version approval, stop decisions, revision history,
   verification, rollback and delivery. Keep confidential decisions private.

## Verification

Check each new link against an isolated Git tree with exact spelling. Remove
the workflow heading and break the index link separately. Require both failures
and both repairs. Rehearse an indexed proposal and a linked replacement.
Missing or superseded authority must stop new, resumed and delegated work
without implementation edits. Check metadata, privacy, history and whitespace.

Run `npm ci` and `npm run verify`. Check the Node 20, 22 and 24 matrix,
including type checks, builds, tests and packaged consumers. Report coverage
and mutation scores as informational. Investigate failed jobs even when a
score has no threshold. Verify the [published sample](../../.github/workflows/pages.yml)
on main. Follow the [release rules](../releasing.md) only under separate
authority. A documentation merge does not authorise a tag or publication
of a package.

Where local prerequisites are missing, record the block and inspect equivalent
steps on the PR and merged revisions. Hold any uncovered requirement.

## Delivery and rollback

Submit a draft PR. Verify main CI, applicable Pages content and navigation
after the owner's merge decision. Record results, revisions and differences
in Outcome and update the index through review. Withdraw an unmerged draft
or revert guidance through review. Preserve the decision and valid navigation,
explain the reversal and repeat verification.

## Owner authorisation

The project owner approved version 1 for this scope on 8 December 2026.
This local edition was recorded afterwards. The maintainer holds the original
decision. Request it if authority is unclear. Each merge requires a separate
owner decision. Present material changes in a linked revision for fresh approval.

## Outcome

### 8 December 2026

Local approval record `f530e67`.

Local verification passed on Node 20.20.2, 22.23.5 and 24.21.0. It covered
128 tests and the packaged ESM and CommonJS runtime and type checks. The
locked install reported 14 advisories including four high and one critical.
Dependency decisions remain separate. No release was requested.

Check the CI matrix, coverage and mutation job. The owner merge decision
and verification of main and the published sample remain outstanding.
