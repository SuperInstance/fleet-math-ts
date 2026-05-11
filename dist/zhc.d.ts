/**
 * Zero Holonomy Consensus (ZHC)
 *
 * Detects constraint satisfaction in a multi-agent system by checking whether
 * every fundamental cycle of the constraint graph has zero holonomy (net
 * constraint violation around closed loops).
 *
 * A constraint graph assigns edge weights representing pairwise agreement
 * constraints. If the constraints are consistent (integrable), the holonomy
 * around every cycle is zero. Non-zero holonomy reveals constraint violations.
 */
import { Edge, ConsensusResult } from './types';
export declare class ConstraintGraph {
    edges: Map<string, Map<string, number>>;
    /**
     * Add a weighted undirected edge between nodes u and v.
     * Weight defaults to 1.0 (tight coupling).
     * Duplicate edges overwrite the previous weight.
     */
    addEdge(u: string, v: string, weight?: number): void;
    /**
     * Return all unique edges as [u, v] pairs.
     */
    getEdgeList(): Edge[];
    /**
     * Nodes in the graph.
     */
    getNodes(): string[];
    /**
     * Find a spanning tree using BFS.
     * Returns edges as [u, v] pairs oriented parent-first.
     */
    spanningTree(): [string, string][];
    /**
     * Compute the fundamental cycles induced by the spanning tree.
     * Each non-tree edge closes exactly one cycle.
     * Returns each cycle as a list of [u, v] edges.
     */
    fundamentalCycles(): [string, string][][];
    /**
     * Compute the holonomy (net constraint violation) around a cycle.
     *
     * Holonomy is the product of edge weights taken with sign orientation
     * along the cycle direction. For a fully consistent constraint graph,
     * holonomy = 1.0 for every cycle.
     *
     * Returns log-magnitude deviation from 1.0:
     *   holonomy = sum over edges of sign * log(weight)
     *
     * A consistent graph yields holonomy = 0 for every cycle.
     */
    holonomy(cycle: [string, string][]): number;
    /**
     * Check whether the constraint graph achieves zero holonomy consensus.
     *
     * Returns:
     * - consensus: true if all fundamental cycles have |holonomy| < tolerance
     * - violations: list of cycles that violate the tolerance
     */
    checkConsensus(tolerance?: number): ConsensusResult;
}
//# sourceMappingURL=zhc.d.ts.map