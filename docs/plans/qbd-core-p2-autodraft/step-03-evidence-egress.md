---
title: "Step 03 - Evidence and egress"
workstream: qbd-core-p2-autodraft
status: pending
---

# Step 03 - Evidence and egress

## Context
Plan: plan.md. Gates: gates.yaml. Scope: docs/decisions/D20261021-qbd-core-p2-autodraft-scope.md.

## Requirements
Kho manifest with A/B/C class, KnowledgePort internal-first, SearchPort with citation, egress_gate code-enforced, provenance records.

## Done when
G-03 passes with trap payloads.

## Closing G-03 against real Kho text
Approval status: on 2026-10-31 the project owner reported that the head of R&D approved hash files (no text) leaving the machine for this purpose. The written record is still to be attached here.

Written record received 2026-12-05: the approval form for taking the class B/C fingerprint file out of Drive, returned by the project owner, who accepts it as the record. It is incomplete: the destination path and people (section 2), the A/B choice, owner and dates for the files without hashes (none now: 144 of 144 have hashes and the trap ran on all of them) (section 4), and the expiry date and keep/delete choice for the Drive folder (section 5) are blank; the signatures are typed "Chấp nhận"; the approver's identity cannot be verified from the form. On 2026-12-06 the project owner accepted the trap run inside Drive (680 blocked, 0 leaked, 408 of 408 controls allowed; a later run reached 690 and 414 of 414) as the real-text trap result. G-03 stays `unverified` until the decision on the files without hashes is recorded; counts are in `docs/reports/qbd-core-p2-autodraft/g-03.txt`.

Primary route: run `kho-fingerprint` on the machine that holds the Kho text, with approval of the head of R&D that hashes (no text) may leave it; run the leak trap against the real fingerprints at that machine and report counts only to `g-03.txt`.

Fallback route, to use only if the primary one cannot be done (no approval, or no machine that can run the command): a time-boxed exception, written and signed by the head of R&D, to load class B/C files into a cloud session and run `kho-load` plus the trap there. Needs scope (files needed for G-03 only), an end date, deletion of files and container afterwards, output outside any git tree, and a report with counts and SHA-256 only. Claude does not apply it on its own. The gate is then recorded as closed by an approved exception, not as designed.

## Risks and rollback
Each step lands as its own commits; reverting them restores the previous state. Nothing is published on any failed check.
