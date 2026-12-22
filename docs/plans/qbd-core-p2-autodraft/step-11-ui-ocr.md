---
title: "Step 11 - Scanned documents (OCR)"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 11 - Scanned documents (OCR)

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
- Scanned PDFs are read with Tesseract on this machine. Pin the version and the Vietnamese data file,
  and record arguments, output, exit codes and that it uses no network (G-34) before building on it.
- Text read by OCR does not count as evidence until a person has checked and confirmed it.

## Done when
G-34 and G-35 pass.

## Risks and rollback
Each slice lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
