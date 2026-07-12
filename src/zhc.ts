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

import { Edge, Cycle, Violation, ConsensusResult } from './types';

export class ConstraintGraph {
  edges: Map<string, Map<string, number>> = new Map();

  /**
   * Add a weighted undirected edge between nodes u and v.
   * Weight defaults to 1.0 (tight coupling).
   * Duplicate edges overwrite the previous weight.
   *
   * Weight must be a finite, strictly positive number. Holonomy is
   * computed as a sum of Math.log(weight) around each fundamental
   * cycle, so non-positive or non-finite weights silently produce
   * NaN holonomy (which then incorrectly passes the |h| < tolerance
   * check). Rejecting them at construction time turns that silent
   * false-positive into a loud error.
   *
   * Self-loops (u === v) are also rejected: the constraint graph is
   * modeled as a simple undirected graph and a self-loop breaks the
   * edge-uniqueness and cycle-finding invariants downstream.
   */
  addEdge(u: string, v: string, weight: number = 1.0): void {
    if (u === v) {
      throw new Error(
        `ConstraintGraph.addEdge: self-loops are not allowed (u === v === ${JSON.stringify(u)})`
      );
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(
        `ConstraintGraph.addEdge: weight must be a finite, positive number; got ${weight} for edge ${JSON.stringify(u)} ↔ ${JSON.stringify(v)}`
      );
    }
    if (!this.edges.has(u)) this.edges.set(u, new Map());
    if (!this.edges.has(v)) this.edges.set(v, new Map());
    this.edges.get(u)!.set(v, weight);
    this.edges.get(v)!.set(u, weight);
  }

  /**
   * Return all unique edges as [u, v] pairs.
   */
  getEdgeList(): Edge[] {
    const seen = new Set<string>();
    const result: Edge[] = [];
    for (const [u, neighbors] of this.edges) {
      for (const [v, weight] of neighbors) {
        const key = u < v ? `${u}:${v}` : `${v}:${u}`;
        if (!seen.has(key)) {
          seen.add(key);
          result.push({ u, v, weight });
        }
      }
    }
    return result;
  }

  /**
   * Nodes in the graph.
   */
  getNodes(): string[] {
    return Array.from(this.edges.keys());
  }

  /**
   * Find a spanning tree using BFS.
   * Returns edges as [u, v] pairs oriented parent-first.
   */
  spanningTree(): [string, string][] {
    const nodes = this.getNodes();
    if (nodes.length === 0) return [];

    const visited = new Set<string>();
    const tree: [string, string][] = [];
    const queue: string[] = [nodes[0]];
    visited.add(nodes[0]);

    while (queue.length > 0) {
      const u = queue.shift()!;
      const neighbors = this.edges.get(u)!;
      if (!neighbors) continue;
      for (const v of neighbors.keys()) {
        if (!visited.has(v)) {
          visited.add(v);
          tree.push([u, v]);
          queue.push(v);
        }
      }
    }

    return tree;
  }

  /**
   * Compute the fundamental cycles induced by the spanning tree.
   * Each non-tree edge closes exactly one cycle.
   * Returns each cycle as a list of [u, v] edges.
   */
  fundamentalCycles(): [string, string][][] {
    const tree = this.spanningTree();
    const treeSet = new Set<string>();
    for (const [u, v] of tree) {
      treeSet.add(`${u}:${v}`);
      treeSet.add(`${v}:${u}`);
    }

    // Build adjacency from tree
    const treeAdj = new Map<string, string[]>();
    for (const [u, v] of tree) {
      if (!treeAdj.has(u)) treeAdj.set(u, []);
      if (!treeAdj.has(v)) treeAdj.set(v, []);
      treeAdj.get(u)!.push(v);
      treeAdj.get(v)!.push(u);
    }

    // BFS to find tree path between any two nodes
    const treePath = (start: string, end: string): [string, string][] => {
      const parent = new Map<string, string | null>();
      const queue: [string, string | null][] = [[start, null]];
      parent.set(start, null);

      while (queue.length > 0) {
        const [cur, par] = queue.shift()!;
        if (cur === end) {
          // Reconstruct path
          const path: [string, string][] = [];
          let node: string | null = end as string;
          while (true) {
            const prev = parent.get(node);
            if (prev === null || prev === undefined) break;
            path.push([prev, node]);
            node = prev;
          }
          return path.reverse();
        }
        const neighbors = treeAdj.get(cur) || [];
        for (const n of neighbors) {
          if (n !== par && !parent.has(n)) {
            parent.set(n, cur);
            queue.push([n, cur]);
          }
        }
      }
      return [];
    };

    const cycles: [string, string][][] = [];
    const allEdges = this.getEdgeList();

    for (const { u, v } of allEdges) {
      if (treeSet.has(`${u}:${v}`)) continue; // tree edge
      const path = treePath(u, v);
      if (path.length > 0) {
        const cycle: [string, string][] = [...path, [v, u]];
        cycles.push(cycle);
      }
    }

    return cycles;
  }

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
   *
   * If the cycle references an edge that has been removed (or otherwise
   * has no weight), this returns NaN rather than silently treating the
   * edge as weight 1; callers can detect that with Number.isNaN.
   */
  holonomy(cycle: [string, string][]): number {
    let h = 0;
    let sawMissing = false;
    for (const [u, v] of cycle) {
      const neighbors = this.edges.get(u);
      if (!neighbors) { sawMissing = true; continue; }
      const w = neighbors.get(v);
      if (w === undefined) { sawMissing = true; continue; }
      h += Math.log(w);
    }
    return sawMissing ? NaN : h;
  }

  /**
   * Check whether the constraint graph achieves zero holonomy consensus.
   *
   * Returns:
   * - consensus: true if all fundamental cycles have |holonomy| < tolerance
   * - violations: list of cycles that violate the tolerance
   *
   * A cycle whose holonomy is NaN (e.g. it references a missing edge) is
   * always treated as a violation, since `|NaN| < tolerance` is false
   * but JavaScript treats `Math.abs(NaN) > tolerance` as false too —
   * the explicit Number.isNaN check makes the violation explicit.
   */
  checkConsensus(tolerance: number = 1e-6): ConsensusResult {
    const cycles = this.fundamentalCycles();
    const violations: Violation[] = [];

    for (const cycle of cycles) {
      const h = this.holonomy(cycle);
      if (Number.isNaN(h) || Math.abs(h) > tolerance) {
        violations.push({ cycle, holonomy: h });
      }
    }

    return {
      consensus: violations.length === 0,
      violations,
    };
  }
}
