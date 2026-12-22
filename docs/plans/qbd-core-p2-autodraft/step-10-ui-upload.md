---
title: "Step 10 - Upload and rebuild"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 10 - Upload and rebuild

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
- Upload `.docx`, `.pdf` with a text layer and Excel files, then build a new version of the topic. An
  earlier version is never changed.
- Every uploaded file is internal: nothing from it may go to a remote provider unless a person with the
  right classifies and approves it outside this step.
- Before any design assumption: find out and pin how Excel is read (library, version, behaviour on
  formulas, hidden sheets, broken files).

## Done when
G-31, G-32 and G-33 pass.

## Risks and rollback
Each slice lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
