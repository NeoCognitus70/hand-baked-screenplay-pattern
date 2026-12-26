# hand-baked-screenplay-pattern

A small, **dependency-free** TypeScript implementation of the
[Screenplay Pattern](https://serenity-js.org/handbook/design/screenplay-pattern/).

It deliberately follows the **design model and naming conventions** popularised
by [Serenity/JS](https://github.com/serenity-js/serenity-js) — `Actor`,
`Ability`, `Task`, `Interaction`, `Question`, `Cast`, `Stage`,
`actor.whoCan(...).attemptsTo(...)`, `Question.about(...)`, `Ensure.that(...)` —
so that the concepts transfer directly.

> **Independent of Serenity/JS.** This project is a hand-baked, from-scratch
> implementation written for learning and lightweight use. It does **not** use,
> bundle, re-export, or depend on any `@serenity-js/*` package, and it is not
> affiliated with or endorsed by the Serenity/JS project. Serenity/JS is the
> reference for the *shape* of the API only.

## Development Workflow

The library is resting. Check [compatibility](docs/compatibility.md),
the [provider decision](docs/adr/0001-provider-selection-boundary.md) and
the [conformance kit](docs/05-provider-conformance-kit.md). Keep provider
selection and consumer migrations separate.

When starting, resuming or delegating work, answer these questions.

  - **What is current?** Reconcile the [backlog](docs/backlog.md), branch, PRs,
    checks, latest handover and [plan index](docs/implementation-plans/_index.md).
    Ask the maintainer for missing evidence. Resolve conflicts before proceeding.
  - **Is a plan required?** Plan substantive changes, including dependencies and
    documentation policy. Within existing authority, read-only investigation,
    planning, meaning-preserving typos, factual status updates and routine records
    are exempt. Record why an exemption applies. Keep all local checks.
  - **Who approved this version?** Use the [template](docs/templates/implementation-plan.template.md).
    Save the design, index it, present it in full and stop for explicit owner
    approval. Record the decision and commit the approved plan and index before
    implementation. Keep private evidence with the maintainer.
  - **May work continue?** Check the item, version, scope, decision and approval
    commit each time. A worklist or passing build cannot grant approval. Stop on
    missing, stale, withdrawn or superseded authority. Respect all recorded holds.
    For material changes link a new version and seek fresh approval. Unattended
    workers must report the blocker and skip dependent work.

### Project checks

Use the [CI workflow](.github/workflows/ci.yml) for the exact steps and pins.

Run `npm ci`, `npm run verify`, and `npm run audit:ci`. Check the Node 20, 22 and 24 matrix,
including type checks, builds, tests, packaged consumers, and dependency audit policy
([`docs/dependency-audit-policy.md`](docs/dependency-audit-policy.md)). Report coverage
and mutation scores as informational. Investigate failed jobs even when a
score has no threshold. Verify the sample from the [Pages workflow](.github/workflows/pages.yml)
on main. Follow the [release rules](docs/releasing.md) only under separate
authority. A documentation merge does not authorise a tag or publication
of a package.

### Delivery and handover

Work on a branch. Record the tested revision and every failed, blocked or skipped
check alongside passing evidence. Open a draft PR within the agreed scope.
The owner decides each merge separately. Verify the resulting main commit,
CI and applicable Pages content before recording delivery. Append actual
results and differences to the approved plan. Reconcile the index and affected
records. For handover, cite the plan Outcome and [change history](CHANGELOG.md).
State the next permitted action and outstanding owner decisions.

## Why the Screenplay Pattern?

The Screenplay Pattern is a user-centred way to model test automation (and any
interaction-heavy code) using the [SOLID principles](https://en.wikipedia.org/wiki/SOLID).
Instead of page objects and procedural steps, you describe **actors** who, using
their **abilities**, perform **tasks** and **interactions** and ask **questions**
about the system under test. The result reads like the domain it tests.

```ts
await actor.attemptsTo(
  SignUp('ada@example.com'),
  Ensure.that(LastResponse.status(), equals(201)),
);
```

## Installation

For repository development:

```bash
npm install
npm run verify   # typecheck + build + unit tests + packed-package smokes
```

For a consumer, download the versioned `.tgz` from the matching
[GitHub release](https://github.com/NeoCognitus70/hand-baked-screenplay-pattern/releases)
and install that immutable artifact:

```bash
gh release download v0.3.0 --pattern '*.tgz'
npm install ./hand-baked-screenplay-pattern-0.3.0.tgz
```

This dependency-free package targets Node.js 20+ and exposes the same
package-root API to native ESM `import` and CommonJS `require` consumers:

```js
// ESM
import { Cast, Question, Stage } from 'hand-baked-screenplay-pattern';

// CommonJS
const { Cast, Question, Stage } = require('hand-baked-screenplay-pattern');
```

## The building blocks

| Concept       | Role |
| ------------- | ---- |
| **Actor**     | A person or external system interacting with the app. Created via `actorCalled('Ada')` or `stage.actor('Ada')`. |
| **Ability**   | Wraps an integration (HTTP, a data store, the clock). The *only* place that knows the mechanics. Retrieved by class with `actor.abilityTo(SomeAbility)`, or bound as an existing object through a typed `AbilityToken`. |
| **Task**      | A business-level activity that composes other activities. `Task.where('#actor signs up', ...)`. |
| **Interaction** | A system-level activity that uses an ability directly. `Interaction.where('#actor clicks', actor => ...)`. |
| **Question**  | A query about the system's state. Use `Question.about('the status', actor => ...)` or the structural `QuestionLike<T>` protocol, answered via `actor.answer(...)`. |
| **Cast**      | Prepares actors with their abilities. `Cast.whereEveryoneCan(...)` shares one ability instance across all actors (stateless abilities); `Cast.whereEachActorCan(() => [...])` builds fresh instances per actor (isolate mutable abilities like `ManageData` / `MakeRequests`). |
| **Stage**     | Instantiates/caches actors, tracks the one in the spotlight, and announces domain events to its crew. |
| **Ensure**    | An interaction that asserts a value meets an `Expectation` (`equals`, `isGreaterThan`, `isPresent`, `includes`, ...). |

### Lightweight notification layer

As actors perform activities, the `Stage` announces `DomainEvent`s
(`activity:starts` / `activity:finishes` / `activity:fails`) to any registered
`StageCrewMember`. A `ConsoleReporter` is included; implement the interface for
your own logging or reporting.

## Quick start

```ts
import {
  Cast,
  Ensure,
  LastResponse,
  MakeRequests,
  ManageData,
  Recall,
  Remember,
  Send,
  Stage,
  Task,
  equals,
  isPresent,
  type HttpClient,
} from 'hand-baked-screenplay-pattern';

// 1. Provide an ability's transport. In production back this with `fetch`.
const client: HttpClient = {
  async send(request) {
    const res = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
    });
    return {
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      body: await res.json(),
    };
  },
};

// 2. Capture intent as a Task, in the language of the domain.
const SignUp = (email: string) =>
  Task.where(
    `#actor signs up as ${email}`,
    Send.a({ method: 'POST', url: '/users', body: { email } }),
    Ensure.that(LastResponse.status(), equals(201)),
    Remember.that('userId', LastResponse.body<{ id: number }>()),
  );

// 3. Put actors on a stage with the abilities they need, and perform.
const stage = new Stage(
  Cast.whereEveryoneCan(MakeRequests.using(client), ManageData.usingAnEmptyStore()),
);

await stage.actor('Ada').attemptsTo(
  SignUp('ada@example.com'),
  Ensure.that(Recall.the('userId'), isPresent()),
);
```

You can also use the default-stage helpers `engage(cast)` and
`actorCalled('Ada')` instead of constructing a `Stage` yourself.

## Writing your own building blocks

**A custom Ability** wraps an integration:

```ts
import { Ability } from 'hand-baked-screenplay-pattern';

class TellTime extends Ability {
  static now() { return new TellTime(() => new Date()); }
  protected constructor(private readonly clock: () => Date) { super(); }
  currentTime() { return this.clock(); }
}
```

**A custom Interaction** uses an ability:

```ts
import { Interaction } from 'hand-baked-screenplay-pattern';

const NoteTheTime = (key: string) =>
  Interaction.where(`#actor notes the time as ${key}`, async (actor) => {
    const now = actor.abilityTo(TellTime).currentTime();
    actor.abilityTo(ManageData).set(key, now);
  });
```

**A custom Question** reads state:

```ts
import { Question } from 'hand-baked-screenplay-pattern';

const TheTime = Question.about('the current time', (actor) =>
  actor.abilityTo(TellTime).currentTime(),
);
```

### Portable adapter contracts

Adapters can expose a structural `QuestionLike<T>` without extending
`Question`, and can bind an existing object through an identity-based,
type-safe `AbilityToken<T>` without extending `Ability`. The original classes
and their lookup forms remain supported:

```ts
import {
  AbilityToken,
  Cast,
  Stage,
  type QuestionLike,
} from 'hand-baked-screenplay-pattern';

interface Clock {
  now(): Date;
}

const Clock = AbilityToken.named<Clock>('Clock');
const CurrentTime: QuestionLike<Date> = {
  answeredBy: actor => actor.abilityTo(Clock).now(),
  toString: () => 'the current time',
};

const actor = new Stage(
  Cast.whereEveryoneCan(Clock.bind({ now: () => new Date() })),
).actor('Ada');

const currentTime: Date = await actor.answer(CurrentTime);
```

Use `Cast.whereEachActorCan(() => [Clock.bind(...)])` when a bound object owns
mutable state and each actor needs an isolated instance. See
[Guide 04](./docs/04-portable-questions-and-abilities.md) for the full contract
and provider-boundary guidance.

### Provider conformance

`providerConformanceCases` and `runProviderConformance(...)` let another
TypeScript Screenplay provider prove the same minimum observable semantics
through a small test adapter. The dependency-free kit covers isolation,
sync/async Questions, ordered execution, stop-on-failure, descriptions,
lifecycle cardinality, and opaque provider-native outcome survival. It does not
require providers to share runtime classes or reporting features. See
[Guide 05](./docs/05-provider-conformance-kit.md).

## Reporting

Beyond the live `ConsoleReporter`, the library can produce a **single,
self-contained static HTML report** after a run. It is built by listening to the
same domain events the `Stage` already announces, so no extra instrumentation is
needed in your tasks.

Group activities into named **scenes** with the runner-agnostic `scene(name, fn)`
helper, register an `HtmlReporter` crew member, and call `testRunFinishes()` when
the run is over:

```ts
import {
  Cast, actorCalled, engage, assign,
  scene, testRunFinishes,
  HtmlReporter,
  MakeRequests, Send, LastResponse, Ensure, equals,
} from 'hand-baked-screenplay-pattern';

engage(Cast.whereEveryoneCan(MakeRequests.using(client)));
assign(HtmlReporter.storingReportsAt('./report'));

await scene('Ada checks the health endpoint', async () => {
  await actorCalled('Ada').attemptsTo(
    Send.a({ method: 'GET', url: '/health' }),
    Ensure.that(LastResponse.status(), equals(200)),
  );
});

testRunFinishes();   // writes ./report/index.html
```

The result is one `index.html` with inline CSS/JS (no external assets or network
requests) showing a pass/fail summary, each scene's status, its nested activity
tree with durations, and error details for failures. A failing `scene(...)`
**re-throws** after recording its outcome, so it still fails your test.

Reporting is **one report per run**: a successful write on `testRunFinishes()`
clears the reporter's event buffer, so a reporter that observes a second run
renders only that run's scenes (each write replaces `index.html`).

Provider adapters can attach an optional typed `ExecutionExtension` to domain
events, preserving native outcomes and metadata without changing the canonical
event names or fields. The built-in reporters ignore unknown extensions. One
runner/provider must remain the sole lifecycle owner for a scenario; see
[Guide 03](./docs/03-event-notification-layer.md#21-provider-extensions-without-flattened-outcomes).

This is **deliberately minimal** — one static, post-run HTML file. It is *not* a
Serenity/JS reporter: there is no live streaming, no screenshots, no JSON feed,
and no multi-file dashboard. For production-grade reporting, use Serenity/JS (see
below).

A few notes:

- `scene` and `testRunFinishes` drive the **default stage**, so they compose with
  `actorCalled(...)`. If you manage your own `Stage`, use its
  `sceneStarts` / `sceneFinishes` / `testRunFinishes` methods to wire scenes into
  your runner's hooks (e.g. an `afterAll`) manually.
- `HtmlReporter.storingReportsAt(dir)` chooses the output directory (default
  `./report`). For tests, `.withWriter(writer)` injects a `ReportWriter` so you
  can capture the HTML without touching disk.
- Reporting is a `StageCrewMember` that observes events — not an actor `Ability`.

### Live sample report

A published example of this reporter's output is at
**<https://neocognitus70.github.io/hand-baked-screenplay-pattern/>**.

It is an **illustrative sample generated from fixed sample data** — not a live or
current CI result, and independent of Serenity/JS. It is produced deterministically
by `renderSampleReport()` (`src/sample/sampleReport.ts`), which drives a small cast
through a dedicated `Stage` with an injected monotonic clock so the output is
byte-stable. `npm run report:sample` compiles the isolated sample bundle into
`dist-sample/` (keeping `src/sample/` out of packaged `dist/`) and writes
`report/index.html`; the `Pages` workflow publishes that file on pushes to `main`
after `npm run verify` passes (the sample's byte-stability, content and
self-containment are checked in `spec/sample-report.spec.ts`). The sample module is
not part of the public API.

## Project layout

```
src/
  screenplay/    Actor, Ability, Activity, Task, Interaction, Question, Cast, Stage, Outcome
  expectations/  Ensure + the expectation library (equals, isGreaterThan, ...)
  abilities/     Demo abilities: MakeRequests (HTTP) and ManageData (in-memory store)
  crew/          ConsoleReporter and HtmlReporter (StageCrewMembers)
  reporting/     Pure report builder (buildReport) and HTML renderer (renderHtml)
  scene/         The scene(name, fn) helper
  conformance/   Provider adapter contract, reusable semantic cases, and aggregate runner
  errors/        ConfigurationError, LogicError, AssertionError
spec/            Vitest specs, including end-to-end worked examples
```

## Scripts

| Script              | Description |
| ------------------- | ----------- |
| `npm run typecheck`    | Type-check `src` and `spec` with no emit. |
| `npm run build`        | Compile ESM and CommonJS JavaScript plus declarations to `dist/`. |
| `npm test`             | Run the Vitest suite. |
| `npm run test:package` | Pack and install into clean ESM/CommonJS runtime and type fixtures. |
| `npm run verify`       | Run typecheck, build, unit tests, and both packed-package smokes. |
| `npm run audit:ci`     | Run fail-closed dependency audit policy checks against `package-lock.json`. |
| `npm run report:sample`| Compile isolated `dist-sample/` bundle and write `report/index.html`. |
| `npm run mutate`       | Mutation-test the suite with Stryker (Node >= 22; score informational, CI lane fails on tool error). |

Mutation testing measures whether the tests *assert* behaviour or merely *execute* it. The current
baseline is a **69.57% mutation score against 95.99% statement coverage** — see
[`docs/mutation-testing.md`](./docs/mutation-testing.md) for what that gap means and how to read a
surviving mutant.

## Versioning & changelog

This project follows [Semantic Versioning](https://semver.org/); while the major
version is `0`, the public API may change between minor versions. The current
version is recorded in [`package.json`](./package.json) and
[`CHANGELOG.md`](./CHANGELOG.md), formatted per
[Keep a Changelog](https://keepachangelog.com/).

During the provider-first iteration, the package-root API used by the sibling
Calculator project follows the stricter additive-change and deprecation policy
in the [Calculator compatibility baseline](./docs/compatibility.md). This keeps
the live consumer operational while provider-neutral seams are introduced.

The canonical distribution channel is a versioned `npm pack` artifact attached
to its matching GitHub release, together with a SHA-256 checksum. The tag-driven
release workflow checks that package, changelog, and tag versions agree, runs
the complete verification gate, and only then creates the release. The project
does not publish to the npm registry. See [Releasing](./docs/releasing.md).

Both `prepack` and `prepublishOnly` run `npm run verify`, so a manually produced
tarball or any future registry publication cannot ship a missing or stale
build. The smoke harness itself uses `npm pack --ignore-scripts` after the gate
has built the distribution, avoiding recursive lifecycle execution.

## Relationship to Serenity/JS

Serenity/JS is a mature, full-featured acceptance-testing framework. If you need
production-grade web/REST testing, rich reporting, and integrations with
Playwright, WebdriverIO, Cucumber, and more, **use Serenity/JS** — this project
is intentionally tiny and exists to demonstrate the pattern from first
principles. The naming here mirrors Serenity/JS so the ideas carry over; the
code does not.

## License

[Apache-2.0](./LICENSE).
