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
 * Run the (2,3)-pebble game to check if the graph contains a spanning
 * minimally rigid subgraph (i.e., is generically rigid in 2D).
 *
 * Standard (k, l)-pebble game with k=2, l=3 (Lee & Streinu, 2008):
 * - Each vertex starts with k=2 pebbles.
 * - For each edge (u, v), gather pebbles until at least l+1 = 4 are
 *   visible on {u, v} combined (i.e., at the endpoints or reachable
 *   from them by reversing directed cover edges, never routing
 *   through the opposite endpoint).
 * - If gathering succeeds, orient the new cover edge from whichever
 *   endpoint still has a free pebble and consume that pebble.
 * - If gathering fails, the edge is rejected (it would violate
 *   (2, 3)-sparsity).
 *
 * A graph is generically rigid in 2D iff the pebble game covers at
 * least 2n - 3 edges (the size of a Laman spanning subgraph).
 *
 * The "l+1 visible" rule is what maintains the (2, 3)-sparsity
 * invariant on the directed cover: it correctly rejects edges whose
 * addition would over-brace any subgraph (e.g., the 6th edge of K4,
 * or edges that connect two rigid subgraphs at a hinge vertex).
 */
function pebbleGameRigid(graph: ConstraintGraph): boolean {
  const nodes = graph.getNodes();
  const n = nodes.length;
  if (n < 2) return true;

  const edges = graph.getEdgeList();
  const target = 2 * n - 3;
  if (edges.length < target) return false;

  // Index nodes by ID
  const idx = new Map<string, number>();
  nodes.forEach((id, i) => idx.set(id, i));

  // Each vertex has k = 2 pebbles
  const k = 2;
  const pebbles: number[] = new Array(n).fill(k);

  // Directed edges: outEdges[i] = list of vertices i points to
  const outEdges: number[][] = Array.from({ length: n }, () => []);

  // Acceptance threshold: l + 1 visible pebbles on {u, v} combined.
  const acceptThreshold = 2 * k; // == l + 1 for l = 2k - 1

  /**
   * Search for one free pebble reachable from `start` via directed
   * cover edges, without routing through the `avoid` vertex (the
   * other endpoint of the candidate edge). The starting vertex's own
   * pebbles do not count — they are already accounted for by the
   * caller, so a "successful" search must move a pebble from elsewhere.
   *
   * On success, reverses every edge on the found path so that one
   * pebble migrates to `start` and returns true.
   */
  function findPebble(start: number, avoid: number): boolean {
    const visited = new Array<boolean>(n).fill(false);
    visited[start] = true;
    if (avoid >= 0) visited[avoid] = true;
    const parent = new Array<number>(n).fill(-1);
    const stack: number[] = [];

    for (const nb of outEdges[start]) {
      if (!visited[nb]) {
        visited[nb] = true;
        parent[nb] = start;
        stack.push(nb);
      }
    }

    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (pebbles[cur] > 0) {
        // Reverse the path cur → ... → start so the pebble at cur
        // migrates to start.
        let node = cur;
        while (node !== start) {
          const par = parent[node];
          outEdges[par] = outEdges[par].filter(e => e !== node);
          outEdges[node].push(par);
          node = par;
        }
        pebbles[cur]--;
        pebbles[start]++;
        return true;
      }
      for (const nb of outEdges[cur]) {
        if (!visited[nb]) {
          visited[nb] = true;
          parent[nb] = cur;
          stack.push(nb);
        }
      }
    }
    return false;
  }

  let covered = 0;

  for (const { u, v } of edges) {
    const ui = idx.get(u)!;
    const vi = idx.get(v)!;

    // Gather pebbles until at least acceptThreshold are visible on
    // {ui, vi} combined, or no more can be gathered.
    while (pebbles[ui] + pebbles[vi] < acceptThreshold) {
      if (pebbles[ui] < k && findPebble(ui, vi)) continue;
      if (pebbles[vi] < k && findPebble(vi, ui)) continue;
      break;
    }

    if (pebbles[ui] + pebbles[vi] >= acceptThreshold) {
      // Cover the edge. Consume one pebble from whichever side has one.
      if (pebbles[ui] > 0) {
        outEdges[ui].push(vi);
        pebbles[ui]--;
      } else {
        outEdges[vi].push(ui);
        pebbles[vi]--;
      }
      covered++;
    }
    // else: edge rejected; not enough pebbles visible.
  }

  return covered >= target;
}

/**
 * Check whether a subgraph (induced by the given nodes) satisfies
 * the Laman sparsity condition (condition 2).
 */
function isSparse(graph: ConstraintGraph, subset: string[]): boolean {
  const set = new Set(subset);
  const k = subset.length;
  if (k < 2) return true;

  let edgeCount = 0;
  for (const u of subset) {
    const neighbors = graph.edges.get(u);
    if (!neighbors) continue;
    for (const v of neighbors.keys()) {
      if (v > u && set.has(v)) {
        edgeCount++;
      }
    }
  }

  return edgeCount <= 2 * k - 3;
}

/**
 * Generate all non-empty subsets of the given node list. Exponential
 * cost; guarded by a caller-side size check.
 */
function generateSubsets(nodes: string[]): string[][] {
  const subsets: string[][] = [];
  const maxExhaustive = Math.min(nodes.length, 16);

  for (let mask = 1; mask < (1 << maxExhaustive); mask++) {
    const subset: string[] = [];
    for (let i = 0; i < maxExhaustive; i++) {
      if (mask & (1 << i)) {
        subset.push(nodes[i]);
      }
    }
    subsets.push(subset);
  }

  return subsets;
}

/**
 * Check condition 2 of Laman's theorem for minimal rigidity.
 * Every subgraph with k ≥ 2 vertices has ≤ 2k - 3 edges.
 *
 * Limited to small graphs (n ≤ 16) by exponential enumeration.
 * For larger graphs use {@link isMinimallyRigid}, which derives
 * sparsity from the pebble game and the edge count.
 */
function allSubgraphsSparse(graph: ConstraintGraph): boolean {
  const nodes = graph.getNodes();
  if (nodes.length > 16) {
    throw new Error(
      `allSubgraphsSparse is exponential; called on n=${nodes.length} vertices. ` +
      'Use isMinimallyRigid (pebble-game based) for graphs this large.'
    );
  }

  const subsets = generateSubsets(nodes);

  for (const subset of subsets) {
    if (subset.length < 2) continue;
    if (!isSparse(graph, subset)) {
      return false;
    }
  }

  return true;
}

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
export function isRigid(graph: ConstraintGraph): boolean {
  const n = graph.getNodes().length;
  const m = graph.getEdgeList().length;

  if (n < 2) return true;
  if (m < 2 * n - 3) return false;

  return pebbleGameRigid(graph);
}

/**
 * Check if the constraint graph is *minimally* rigid.
 *
 * A graph is minimally rigid (Laman) iff:
 *   (a) it is rigid, and
 *   (b) |E| = 2|V| - 3.
 *
 * This follows from Laman's theorem: a rigid graph has a Laman spanning
 * subgraph H with 2|V| - 3 edges; if |E(G)| = 2|V| - 3 then H = G, so
 * G itself is Laman (and therefore (2, 3)-sparse). This formulation is
 * valid for any n; the brute-force subgraph enumeration in
 * {@link allSubgraphsSparse} is only used by direct callers that need
 * the explicit sparsity witness and is limited to small graphs.
 */
export function isMinimallyRigid(graph: ConstraintGraph): boolean {
  const n = graph.getNodes().length;
  const m = graph.getEdgeList().length;

  if (n < 2) return true;
  if (m !== 2 * n - 3) return false;

  return isRigid(graph);
}

/**
 * Compute the rigid margin — how close the graph is to losing rigidity.
 *
 * margin = |E| - (2|V| - 3)
 *
 * Positive: redundant constraints (over-braced)
 * Zero: minimally rigid
 * Negative: flexible (not rigid)
 */
export function rigidMargin(graph: ConstraintGraph): number {
  const n = graph.getNodes().length;
  const m = graph.getEdgeList().length;
  return m - (2 * n - 3);
}
