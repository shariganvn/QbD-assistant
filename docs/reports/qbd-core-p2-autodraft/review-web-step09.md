# Independent review of the web API and React pages (step 09)

Date: 2026-12-23. Reviewer: a separate read-only code-review agent with no share in the writing.
It did not run anything; the findings below were fixed test-first by the author of the change.
No critical finding and no sign-in or role bypass was found.

| # | Severity | Finding | State |
|---|----------|---------|-------|
| 1 | high | The head could sign bytes that were not on screen | fixed: the page sends the three hashes it showed; a difference is 409 |
| 2 | high | Totals called a section complete while it still had open markers | fixed: state `partial`, counted apart everywhere |
| 3 | medium | A damaged build looked empty and could be signed | fixed: one reader for listing, reading and signing |
| 4 | medium | A stale tab could name one person while another was recorded | fixed: the action carries the shown name; a difference is 409 |
| 5 | medium | An expired session or failed sign-out left a signed-in screen | fixed |
| 6 | low | A running build was reported as failed | fixed: worded as running or interrupted |
| 7 | low | A late candidate reply could return for an edited intake | fixed (no automated test) |
| 8 | low | The built pages were missing from packaging | fixed in pyproject (install not tried) |

Findings 5 to 8 are in the React code or packaging, which have no automated tests here.

Checked in Chromium on synthetic data: signing works; a tab left open after another person signed in
is refused; a removed session leads back to the sign-in form.

The 27 finished builds already on the owner's machine are all accepted by the stricter reader.

## Not fixed (present before this change)

- A corrupt latest `a13-record-N.json` is skipped: the older signature shows as current and every
  new attempt returns 409. It should be reported as unreadable.
- No socket timeout; threads and sessions are unbounded.
- A build log can pick up another thread's traceback (`redirect_stderr` is process-wide).
- A non-ASCII form token gives 500 instead of 403.
- Loopback assumptions to revisit before any network use: cookie without `Secure` and shared across
  localhost ports, token readable by local clients, anyone local can lock out an account.

The fixes themselves have not had a second independent review.
