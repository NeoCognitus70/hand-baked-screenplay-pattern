---
version: 1
created: 2026-12-08T20:35Z
updated: 2026-12-09T14:26Z
project: hand-baked-screenplay-pattern
type: implementation-plan
item: LIFECYCLE-P7-B2
status: implemented
approved: "2026-12-08"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-09"
delivered-by: project owner
pull-request: https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/pull/59
merge-commit: 876c2a63203703a95c0b814d863ee9ed71512a55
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

### 9 December 2026

The owner merged [59](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/pull/59)
at 14:17:06 UTC as `876c2a6`. [Main CI](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/actions/runs/48321975883)
passed on Node 20, 22 and 24. Informational coverage ran on 20 only.
Mutation testing and upload passed. [Pages](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/actions/runs/48321975759)
deployed this revision. The [sample](https://neocognitus70.github.io/hand-baked-screenplay-pattern/)
returned HTTP 200 and explicitly labels its one failing scene as illustrative.
No release or dependency change was part of this delivery.

The merged tree matched the reviewed revision. The deployment identified
that merge. In an independent export the local links resolved by exact name.
Removing the workflow heading or index link failed the navigation check.
Restoring each passed. Only these delivery records await review for this item.
