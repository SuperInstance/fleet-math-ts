/**
 * Laman rigidity analysis
 *
 * Laman's theorem states that a generic bar-joint framework in 2D is
 * minimally rigid iff it satisfies:
 *   1. |E| = 2|V| - 3  (exactly the right number of edges)
 *   2. Every subgraph with k ≥ 2 vertices has at most 2k - 3 edges
 *
 * A rigid framework has no continuous deformations. A minimally rigid
 * framework is rigid and removing any edge makes it flexible.
 *
 * For general (not minimal) rigidity, we use the (2,3)-pebble game
 * algorithm to determine whether the graph contains a spanning minimally
 * rigid subgraph — the necessary and sufficient condition for generic
 * rigidity in 2D.
 *
 * References:
 * - Laman, G. (1970). On graphs and rigidity of plane skeletal structures.
 * - Lee, A., Streinu, I. (2008). Pebble game algorithms and sparse graphs.
 */
import { ConstraintGraph } from './zhc';
/**
 * Check if the constraint graph is rigid.
 *
 * A framework is rigid if it has no continuous deformations (flexes).
 * Uses the (2,3)-pebble game algorithm for correct generic rigidity
 * checking in 2D.
 *
 * Returns true if the graph contains a spanning minimally rigid subgraph,
 * i.e., the rigidity matrix has rank 2|V| - 3.
 */
export declare function isRigid(graph: ConstraintGraph): boolean;
/**
 * Check if the constraint graph is *minimally* rigid.
 *
 * Minimally rigid: |E| = 2|V| - 3 and every subgraph is Laman-sparse.
 * Removing any edge loses rigidity.
 */
export declare function isMinimallyRigid(graph: ConstraintGraph): boolean;
/**
 * Compute the rigid margin — how close the graph is to losing rigidity.
 *
 * margin = |E| - (2|V| - 3)
 *
 * Positive: redundant constraints (over-braced)
 * Zero: minimally rigid
 * Negative: flexible (not rigid)
 */
export declare function rigidMargin(graph: ConstraintGraph): number;
//# sourceMappingURL=laman.d.ts.map