---
title: "Step 12 - Comments and approval"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 12 - Comments and approval

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
- The head of R&D comments on a section of a version; the researcher sees the list, adds documents and
  builds a new version; then A13 signs the whole version, as today. A comment is never dossier content.

## Done when
G-36 and G-37 pass.

## Not in this plan
Opening the server to the company network. It needs its own security review.

## Risks and rollback
Each slice lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
