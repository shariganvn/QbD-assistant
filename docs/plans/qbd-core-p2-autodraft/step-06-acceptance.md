---
title: "Step 06 - Acceptance"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 06 - Acceptance

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
Cases for each main N group plus a combination and an out-of-scope case; negative paths; determinism; A13 sign-off on one case; tag.

## Done when
G-10 passes.

## Risks and rollback
Each step lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.

## Progress
- `python -m qbd_core accept --cases qbd_core/tests/fixtures/acceptance/cases.json --out-dir docs/reports/qbd-core-p2-autodraft/g-10` runs 16 cases twice and compares exit code and bytes. Evidence: `g-10.txt`, `g-10/`.
- Out of scope is covered by a form outside the 38; NCE and biologics cannot be detected from the three inputs.
- Not done: A13 sign-off, real knowledge documents, G-03, G-08. G-10 stays unverified.

## Preparing G-10 (2026-12-06)
State: G-03 passed (144 of 144 restricted Kho files fingerprinted, trap run on all). Still open for G-10: real knowledge documents, A13 sign-off on one case, and the open appendix C items.

What the current `accept` report shows about the open items (`g-10-data-requests.md`, counts of sections by reason, not content):
- Most gaps are agents with no model provider configured (about 15 agents). Real knowledge documents alone do not close them: they need a provider chosen by the owner, called only through the egress gate.
- Some agents are blocked on human inputs, not on data: the CQA set not yet confirmed at the confirmation point, the team's own experimental data, and the team's risk judgement.
- Two sections per case are marked not applicable for the second strength onward; those are by design.

Plan, in order; each line needs the owner's answer or permission where stated:
1. Choose the model provider and model for the pipeline (owner decision). Done 06/12/2026: Anthropic, `claude-sonnet-5-5` (docs/decisions/D20261206-model-provider.md); the API key and the `enabled` switch are still the owner's to set. Until then appendix C cannot reach 17/17 whatever the knowledge.
2. Load real knowledge from class A files only with `kho-load --classes A`: needs the owner's classification table (the Google Sheet exported as xlsx) and permission to download the class A files (249 files; 28 are approved to leave). Output goes outside the git tree.
3. Run `accept` against those documents into a folder outside git. Per-case reports hold counts only; copy `g-10.txt` and the counts into `docs/reports/qbd-core-p2-autodraft/` and nothing that quotes document text.
4. Record the CQA confirmation for the chosen sample case (owner), then the head of R&D reviews one case and signs it (A13); the signature is a written record the owner attaches.
5. Update `g-10.txt` and the gate only after the 16 cases meet the invariant or carry an N.A. reason, with the sign-off attached.

Not started: nothing in this list has been downloaded or run.
