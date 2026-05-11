/**
 * H1 — Homological emergence detection
 *
 * The first Betti number β₁ counts independent cycles (holes) in the
 * constraint graph. When β₁ is large relative to the number of vertices,
 * the system has many degrees of freedom and may exhibit emergent
 * behavior that wasn't explicitly programmed.
 *
 * Emergence severity scales β₁ by the maximum possible cycles for the
 * given number of vertices (complete graph K_n).
 */
import { ConstraintGraph } from './zhc';
/**
 * Compute the first Betti number β₁ of the constraint graph.
 *
 * β₁ = |E| - |V| + c
 * where c is the number of connected components.
 *
 * β₁ counts independent cycles. Zero means the graph is a forest (acyclic).
 */
export declare function betti1(graph: ConstraintGraph): number;
/**
 * Compute emergence severity — a normalized measure of how much
 * "unexpected behavior" the system's topology can support.
 *
 * severity = β₁ / β₁_max
 * where β₁_max = K_n.maxCycles - n + 1 = n(n-1)/2 - n + 1 = (n-1)(n-2)/2
 *
 * Returns a value in [0, 1]. Near 0 = tree-like (predictable).
 * Near 1 = fully connected (maximum emergent potential).
 */
export declare function emergenceSeverity(graph: ConstraintGraph): number;
/**
 * Detect whether emergence is occurring above a given threshold.
 *
 * threshold: value in [0, 1]. Default 0.3 means "at least 30% of
 * maximal cycle complexity."
 *
 * When true, the constraint graph has enough topological complexity
 * to support emergent self-organization.
 */
export declare function detectEmergence(graph: ConstraintGraph, threshold?: number): boolean;
//# sourceMappingURL=h1.d.ts.map