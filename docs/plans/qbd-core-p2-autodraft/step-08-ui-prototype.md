---
title: "Step 08 - Web UI prototype"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 08 - Web UI prototype

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements (agreed with the project owner on 2026-12-22)
- Users: the researcher drafting P.2 (main), the head of R&D reviewing, and demonstrations.
- Vietnamese, desktop screens. A clean, light, modern working tool; colour carries status only.
- Screens: topic list (one row per topic, builds are versions inside it); P.2 reading view (section tree,
  content, status label per section, progress bar); adding documents to a section; per-section comments
  and A13 signing.
- Motion on every change of menu item or in-page tab: a fade with a small slide and a moving tab marker,
  150 to 250 ms, off when the system asks for reduced motion.
- Designed for later use on the company network; delivered for one machine.

## Work
A clickable mock-up in `tools/qbd-ui-mockup/` (React, TypeScript, Mantine, built with Vite) with
synthetic data marked as synthetic, no external resource. The owner and one real user try it; their changes are applied before step 09 starts.

## Open for the review
What makes two builds the same topic. Proposed: same substances, dosage form and market (the intake
digest); the name is only a label.

## Done when
G-26 passes.

## Risks and rollback
Each slice lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
