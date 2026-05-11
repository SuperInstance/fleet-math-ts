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
export class ConstraintGraph {
    edges = new Map();
    /**
     * Add a weighted undirected edge between nodes u and v.
     * Weight defaults to 1.0 (tight coupling).
     * Duplicate edges overwrite the previous weight.
     */
    addEdge(u, v, weight = 1.0) {
        if (!this.edges.has(u))
            this.edges.set(u, new Map());
        if (!this.edges.has(v))
            this.edges.set(v, new Map());
        this.edges.get(u).set(v, weight);
        this.edges.get(v).set(u, weight);
    }
    /**
     * Return all unique edges as [u, v] pairs.
     */
    getEdgeList() {
        const seen = new Set();
        const result = [];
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
    getNodes() {
        return Array.from(this.edges.keys());
    }
    /**
     * Find a spanning tree using BFS.
     * Returns edges as [u, v] pairs oriented parent-first.
     */
    spanningTree() {
        const nodes = this.getNodes();
        if (nodes.length === 0)
            return [];
        const visited = new Set();
        const tree = [];
        const queue = [nodes[0]];
        visited.add(nodes[0]);
        while (queue.length > 0) {
            const u = queue.shift();
            const neighbors = this.edges.get(u);
            if (!neighbors)
                continue;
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
    fundamentalCycles() {
        const tree = this.spanningTree();
        const treeSet = new Set();
        for (const [u, v] of tree) {
            treeSet.add(`${u}:${v}`);
            treeSet.add(`${v}:${u}`);
        }
        // Build adjacency from tree
        const treeAdj = new Map();
        for (const [u, v] of tree) {
            if (!treeAdj.has(u))
                treeAdj.set(u, []);
            if (!treeAdj.has(v))
                treeAdj.set(v, []);
            treeAdj.get(u).push(v);
            treeAdj.get(v).push(u);
        }
        // BFS to find tree path between any two nodes
        const treePath = (start, end) => {
            const parent = new Map();
            const queue = [[start, null]];
            parent.set(start, null);
            while (queue.length > 0) {
                const [cur, par] = queue.shift();
                if (cur === end) {
                    // Reconstruct path
                    const path = [];
                    let node = end;
                    while (true) {
                        const prev = parent.get(node);
                        if (prev === null || prev === undefined)
                            break;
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
        const cycles = [];
        const allEdges = this.getEdgeList();
        for (const { u, v } of allEdges) {
            if (treeSet.has(`${u}:${v}`))
                continue; // tree edge
            const path = treePath(u, v);
            if (path.length > 0) {
                const cycle = [...path, [v, u]];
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
     */
    holonomy(cycle) {
        let h = 0;
        for (const [u, v] of cycle) {
            const neighbors = this.edges.get(u);
            if (!neighbors)
                continue;
            const w = neighbors.get(v);
            if (w === undefined)
                continue;
            h += Math.log(w);
        }
        return h;
    }
    /**
     * Check whether the constraint graph achieves zero holonomy consensus.
     *
     * Returns:
     * - consensus: true if all fundamental cycles have |holonomy| < tolerance
     * - violations: list of cycles that violate the tolerance
     */
    checkConsensus(tolerance = 1e-6) {
        const cycles = this.fundamentalCycles();
        const violations = [];
        for (const cycle of cycles) {
            const h = this.holonomy(cycle);
            if (Math.abs(h) > tolerance) {
                violations.push({ cycle, holonomy: h });
            }
        }
        return {
            consensus: violations.length === 0,
            violations,
        };
    }
}
//# sourceMappingURL=zhc.js.map