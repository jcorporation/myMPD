JavaScript Refactoring and Test Plan
====================================

Purpose
-------

Refactor the frontend incrementally so that deterministic logic can be tested
without a browser, while DOM, application state, and network behavior remain at
clear boundaries. Preserve current behavior and the existing classic-script
integration points during the work.

Constraints and principles
--------------------------

- The frontend is currently made from classic scripts. ``build.sh`` concatenates
  those scripts into the release bundle, so do not add ES module imports or
  convert the whole application to modules without a separate build-system plan.
- Refactor one function group or feature at a time; avoid broad renames and
  speculative abstractions.
- Keep pure functions free of DOM, network, storage, timers, and mutable app state.
  Pass values such as locale, timezone, or configuration explicitly when they
  affect a result.
- Keep existing global functions as thin adapters when existing markup or other
  scripts call them.
- Test production code, not a reimplementation. Do not maintain a second copy of
  production function signatures solely for tests.
- Use the small DOM stand-in only for simple helper behavior. Use a real browser
  check when native DOM behavior is part of the requirement.

Target flow
-----------

::

   event or global entry point
             |
             v
   thin UI / application adapter
       |                 |
       v                 v
   pure transformation   effect adapter (DOM, API, storage, timer)
       |                 |
       +---- tests -------+

The diagram is a boundary guide, not a requirement to add layers to every
function. Simple functions can remain direct and global if that is clearer.

Implementation phases
---------------------

1. **Inventory by feature.** When starting a feature, identify its entry points,
   pure transformations, side effects, current tests, and relevant callers. Keep
   this inventory local to the change rather than trying to classify every
   function before work begins.
2. **Extract and test pure logic.** Start with parsing, formatting, validation,
   conversion, and request-building logic. Give functions explicit inputs and
   outputs, add JSDoc to the source function, and add table-driven tests for
   normal, empty, malformed, and boundary values.
3. **Keep UI adapters thin.** Event handlers should read required DOM values,
   call pure helpers, and apply the result. Avoid moving all DOM code into a
   framework or adding a general dependency-injection system.
4. **Test effect boundaries.** Use narrow stubs for API, storage, timers, and
   global state when testing adapters. Keep API integration tests separate and
   continue to use only disposable instances for state-mutating suites.
5. **Add browser coverage selectively.** Add a real-browser test only for
   behavior that the Node VM and lightweight DOM stand-in cannot represent, such
   as browser event ordering, focus, layout, or native element behavior.
6. **Improve source type-checking incrementally.** Keep JSDoc types beside the
   implementation. Fix compiler diagnostics in small file/feature groups and
   review diagnostics after each group. Do not enable the full frontend check as
   a CI gate until its existing diagnostics are resolved. Do not restore a
   manually duplicated test API type contract.
7. **Review module boundaries later.** Reconsider ES modules or a bundler only
   after enough isolated code justifies that build-system change. It is not a
   prerequisite for useful unit tests.

Per-change acceptance criteria
------------------------------

- The test invokes the production function or adapter under test.
- Assertions describe behavior, including important boundary cases, rather than
  only checking that a function exists or returns a value of the expected type.
- Tests do not require a live myMPD server unless they are explicitly API
  integration tests.
- ``./build.sh jstest`` and ``./build.sh lint`` pass; the frontend lint uses a
  temporary ``MYMPD_BUILDDIR`` to avoid writing generated output into ``dist/``.
- If source JSDoc or types change, inspect the relevant TypeScript diagnostics
  and record any remaining broader failures without suppressing unrelated code.

Progress
--------

- **Completed:** Added ``./build.sh jstest`` using Node's built-in test runner
  and included it in CI.
- **Completed:** Added tests for selected utility functions and DOM helpers,
  including parsing boundaries and simple element construction behavior.
- **Completed:** Replaced the old browser ``unit.js`` smoke page with an automated
  locale-formatting test and removed the obsolete page and setup script.
- **Completed:** Extracted ``formatDateForLocale(secs, locale, timezone)`` as a
  pure function; ``fmtDate(secs)`` remains the global-facing wrapper.
- **Completed:** Extracted search-component serialization into
  ``formatSearchExpressionComponent`` with explicit view and MPD capability
  inputs; the existing global function remains a thin state adapter. Added tests
  for escaping, operator-free tags, numeric comparisons, capability fallbacks,
  and wrapper delegation.
- **Completed:** Extracted pure search-component parsing and full expression
  composition. Kept ``parseExpression`` as the malformed-input logging adapter
  and ``createSearchExpression`` as the DOM-data adapter. Added tests for
  escaped and operator-free parsing, malformed input, empty expressions,
  composition with existing chips and current input, and adapter behavior.
- **Completed:** Added behavioral tests for URI classification and playlist-name
  validation using the existing production-code VM harness.
- **Completed:** Extracted JSON-RPC fetch-option and body construction into
  ``createApiRequestOptions`` and used it in the existing fetch adapter. Added
  tests for transport defaults, serialized request fields, and optional session
  headers.
- **Completed:** Extracted ``getApiResponseKind`` as a pure response-shape
  classifier and used it in ``checkAPIresponse``; notification, readiness,
  logging, and callback effects remain in the adapter. Tests cover recognized
  shapes, invalid shapes, and classification precedence.
- **Completed:** Removed the manually maintained ``TestedHelpers`` type contract
  and its ``jstypecheck`` command because the VM-loaded functions were cast to
  that contract rather than checked against their source annotations.
- **In progress:** Continue with one feature group at a time. Existing
  event-handler and callback nullability diagnostics remain in the search
  expression and API files; the full ``htdocs/js/jsconfig.json`` check remains
  outside the CI gate.

Next recommended work
---------------------

Next, review API effect boundaries such as stale view-request suppression and
response callback behavior. Use focused adapter tests only where they verify
observable guarantees; avoid another abstraction if existing seams are already
clear.
