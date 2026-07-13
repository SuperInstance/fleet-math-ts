# Production Hardening — Round 4 (2026-07-11)

This branch tracks production-readiness fixes for `@superinstance/fleet-math`.

Scope:
- Audit math implementations for numerical correctness (ZHC holonomy, H1 Betti
  number, Laman pebble game, Field RBF coverage).
- Tighten tests so failures are real (no fake-green).
- Reconcile README claims with what the code actually does.
- Add lint/format/typecheck gates to CI-relevant npm scripts.

Each fix is pushed as its own commit with verification output captured in the
commit message.
