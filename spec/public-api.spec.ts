import { describe, expect, it } from 'vitest';

import * as api from '../src/index.js';

/**
 * Public-API surface canary (HBSP-13, HBSP-29, HBSP-36).
 *
 * The sibling `calculator-screenplay-bdd` project consumes the immutable
 * `v0.3.0` GitHub release tarball of this package, importing named runtime
 * exports from the package root. An accidental rename or removal of one of
 * those exports would type-check and build cleanly *here* (if nothing internal
 * references the export) and only surface as a broken build in the consumer.
 *
 * This spec pins all 43 documented runtime root exports (15 Calculator baseline
 * + 28 documented public surface) so any regression fails fast in THIS repo's
 * gate instead. Type and shape compatibility are pinned by
 * `public-api.types.spec.ts`.
 *
 * Adding new exports is fine (additive). Removing or renaming one listed here is
 * a breaking change to the public surface and must be a deliberate, documented
 * decision, not an accident.
 */
describe('public API surface (package root exports)', () => {
  // Exact runtime value exports consumed by calculator-screenplay-bdd at
  // 2b10090. Keep this list aligned with docs/compatibility.md.
  const consumedByCalculator = [
    'Ability',
    'Cast',
    'Ensure',
    'Interaction',
    'LastResponse',
    'MakeRequests',
    'ManageData',
    'Question',
    'Recall',
    'Remember',
    'Send',
    'Stage',
    'Task',
    'equals',
    'includes',
  ] as const;

  const documentedSurface = [
    // screenplay core
    'Actor',
    'AbilityBinding',
    'AbilityToken',
    'Outcome',
    'isQuestionLike',
    'providerConformanceCases',
    'runProviderConformance',
    // default-stage facade
    'actorCalled',
    'actorInTheSpotlight',
    'assign',
    'engage',
    'resetDefaultStage',
    'sceneStarts',
    'sceneFinishes',
    'testRunFinishes',
    // expectations
    'Expectation',
    'isGreaterThan',
    'isLessThan',
    'isNot',
    'isPresent',
    // crew + reporting
    'ConsoleReporter',
    'HtmlReporter',
    'buildReport',
    'renderHtml',
    'scene',
    // errors
    'ConfigurationError',
    'LogicError',
    'AssertionError',
  ] as const;

  it.each([...consumedByCalculator])('exports %s (consumed by the sibling calculator)', (name) => {
    expect(api).toHaveProperty(name);
    expect((api as Record<string, unknown>)[name]).toBeDefined();
  });

  it.each([...documentedSurface])('exports %s (documented public surface)', (name) => {
    expect(api).toHaveProperty(name);
    expect((api as Record<string, unknown>)[name]).toBeDefined();
  });

  it('guards all 43 documented runtime exports and does not regress the count', () => {
    const expectedTotal = consumedByCalculator.length + documentedSurface.length;
    expect(expectedTotal).toBe(43);

    const runtimeExports = Object.keys(api).filter(
      (key) => (api as Record<string, unknown>)[key] !== undefined,
    );

    expect(runtimeExports.length).toBeGreaterThanOrEqual(expectedTotal);
  });
});
