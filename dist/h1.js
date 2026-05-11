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
/**
 * Compute the first Betti number β₁ of the constraint graph.
 *
 * β₁ = |E| - |V| + c
 * where c is the number of connected components.
 *
 * β₁ counts independent cycles. Zero means the graph is a forest (acyclic).
 */
export function betti1(graph) {
    const nodes = graph.getNodes();
    const edges = graph.getEdgeList();
    const n = nodes.length;
    const m = edges.length;
    // Count connected components via BFS
    const adj = new Map();
    for (const n of nodes)
        adj.set(n, []);
    for (const { u, v } of edges) {
        adj.get(u).push(v);
        adj.get(v).push(u);
    }
    const visited = new Set();
    let components = 0;
    for (const node of nodes) {
        if (!visited.has(node)) {
            components++;
            const queue = [node];
            visited.add(node);
            while (queue.length > 0) {
                const cur = queue.shift();
                for (const nb of adj.get(cur) || []) {
                    if (!visited.has(nb)) {
                        visited.add(nb);
                        queue.push(nb);
                    }
                }
            }
        }
    }
    return m - n + components;
}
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
export function emergenceSeverity(graph) {
    const nodes = graph.getNodes();
    const n = nodes.length;
    if (n < 3)
        return 0;
    const b1 = betti1(graph);
    const maxCycles = (n * (n - 1)) / 2 - n + 1; // β₁_max for K_n
    if (maxCycles <= 0)
        return 0;
    return b1 / maxCycles;
}
/**
 * Detect whether emergence is occurring above a given threshold.
 *
 * threshold: value in [0, 1]. Default 0.3 means "at least 30% of
 * maximal cycle complexity."
 *
 * When true, the constraint graph has enough topological complexity
 * to support emergent self-organization.
 */
export function detectEmergence(graph, threshold = 0.3) {
    return emergenceSeverity(graph) >= threshold;
}
//# sourceMappingURL=h1.js.map