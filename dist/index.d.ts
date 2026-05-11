/**
 * fleet-math — Core fleet math for multi-agent constraint systems
 *
 * Exports:
 * - ZHC: Zero Holonomy Consensus for constraint satisfaction
 * - H1: Homological emergence detection
 * - Laman: Rigidity analysis via Laman's theorem
 * - Field: Continuous constraint field with gap detection
 */
export { ConstraintGraph } from './zhc';
export { betti1, emergenceSeverity, detectEmergence } from './h1';
export { isRigid, isMinimallyRigid, rigidMargin } from './laman';
export { Field } from './field';
export type { Edge, Cycle, Violation, ConsensusResult, Gap } from './types';
//# sourceMappingURL=index.d.ts.map