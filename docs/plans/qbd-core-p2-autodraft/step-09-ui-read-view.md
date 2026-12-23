---
title: "Step 09 - Topic list and reading view"
workstream: qbd-core-p2-autodraft
status: in-progress
---

# Step 09 - Topic list and reading view

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
- Front end in React, TypeScript and Mantine, built with Vite (owner decision, 2026-12-23; replaces
  the earlier choice of hand-written files with no framework). Versions pinned by the lock file.
- Keep the Python standard-library server: it serves the built files and a JSON API. Nothing loads
  from the network. The content security policy stays deny-by-default, allowing scripts from the
  server itself only. Every API call keeps the sign-in, role and request checks of the current pages.
- Proposed, to confirm before this step starts: commit the built files so the machine running the
  server needs no Node.
- The draft page stays in its sandbox.
- Topic list with versions; P.2 reading view; motion as in step 08. The design must not assume
  loopback, but the server still listens on loopback only.
- Guidance for all 43 sections: Vietnamese title, what document or data to supply, which department
  supplies it. Drafted by the assistant, shown as unconfirmed until a named person approves it.
- Draft text written by a model is labelled as machine-written and shows its sources; with no model the
  section stays a gap. Turning a model on stays outside the web page.
- Old test runs need not appear in the new list. Accounts are still made on the command line.

## Done when
G-27, G-28, G-29 and G-30 pass.

## State on 2026-12-23
- G-27 to G-30 pass (docs/reports/qbd-core-p2-autodraft/g-27-web.txt to g-30-web.txt).
- Started at the owner's request before G-26: changes from a real user's review are still to come.
- Source in `tools/qbd-web/`, built into `qbd_core/webui/`, served under `/app/`. The old pages stay
  at `/` until the new ones have been tried.
- Independent review done and its findings fixed (docs/reports/qbd-core-p2-autodraft/review-web-step09.md).
- Open: whether to commit the built files; faults that predate this change, listed in the review.

## Risks and rollback
Each slice lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
