import { describe, it, expect } from 'vitest';
import { ConstraintGraph, betti1, emergenceSeverity, detectEmergence, isRigid, isMinimallyRigid, rigidMargin, Field } from '../src/index';

describe('ZHC — ConstraintGraph', () => {
  it('should add edges bidirectionally', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b', 2.0);
    expect(g.edges.get('a')?.get('b')).toBe(2.0);
    expect(g.edges.get('b')?.get('a')).toBe(2.0);
  });

  it('should compute spanning tree of a triangle', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('a', 'c');
    const tree = g.spanningTree();
    expect(tree.length).toBe(2); // |V| - 1 = 2
  });

  it('should find fundamental cycles in a triangle', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('a', 'c');
    const cycles = g.fundamentalCycles();
    expect(cycles.length).toBe(1); // exactly 1 cycle
  });

  it('should achieve zero holonomy for consistent triangle', () => {
    // Consistent: edges multiply around cycle = 1*1*1 = 1 → log=0
    const g = new ConstraintGraph();
    g.addEdge('a', 'b', 1.0);
    g.addEdge('b', 'c', 1.0);
    g.addEdge('a', 'c', 1.0);
    const result = g.checkConsensus();
    expect(result.consensus).toBe(true);
    expect(result.violations.length).toBe(0);
  });

  it('should detect holonomy violation', () => {
    // Inconsistent: 2*2*2 = 8 → log(8) ≈ 2.08 > 1e-6
    const g = new ConstraintGraph();
    g.addEdge('a', 'b', 2.0);
    g.addEdge('b', 'c', 2.0);
    g.addEdge('a', 'c', 2.0);
    const result = g.checkConsensus();
    expect(result.consensus).toBe(false);
    expect(result.violations.length).toBe(1);
  });

  it('should achieve consensus when weights multiply to 1 (non-trivial)', () => {
    // 2 * 0.5 * 1 = 1 → log(1) = 0. This is the non-trivial consistency
    // case: weights other than 1 can still be consistent when their
    // product around every cycle equals 1.
    const g = new ConstraintGraph();
    g.addEdge('a', 'b', 2.0);
    g.addEdge('b', 'c', 0.5);
    g.addEdge('a', 'c', 1.0);
    const result = g.checkConsensus();
    expect(result.consensus).toBe(true);
    expect(result.violations.length).toBe(0);
  });

  it('should reject non-positive edge weights at construction', () => {
    const cases: Array<[string, number]> = [
      ['zero', 0],
      ['negative', -1.5],
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['-Infinity', -Infinity],
    ];
    for (const [label, w] of cases) {
      const g = new ConstraintGraph();
      expect(() => g.addEdge('a', 'b', w), `${label} should throw`).toThrow();
    }
  });

  it('should reject self-loops at construction', () => {
    const g = new ConstraintGraph();
    expect(() => g.addEdge('a', 'a', 1.0)).toThrow();
  });

  it('should handle empty and singleton graphs (no cycles -> trivially consistent)', () => {
    expect(new ConstraintGraph().checkConsensus().consensus).toBe(true);
    const g = new ConstraintGraph();
    g.addEdge('a', 'b', 1.0);
    expect(g.checkConsensus().consensus).toBe(true);
    expect(g.fundamentalCycles().length).toBe(0);
  });
});

describe('H1 — Emergence detection', () => {
  it('should have β₁ = 0 for a tree', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('c', 'd');
    expect(betti1(g)).toBe(0);
  });

  it('should have β₁ = 1 for a triangle', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('a', 'c');
    expect(betti1(g)).toBe(1);
  });

  it('should have β₁ = 3 for K_4', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('a', 'c');
    g.addEdge('a', 'd');
    g.addEdge('b', 'c');
    g.addEdge('b', 'd');
    g.addEdge('c', 'd');
    expect(betti1(g)).toBe(3); // 6 - 4 + 1 = 3
  });

  it('should detect emergence above threshold', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('c', 'd');
    g.addEdge('d', 'a'); // square — β₁ = 1
    g.addEdge('a', 'c'); // diagonal — β₁ = 2
    // 4 nodes, 5 edges → β₁ = 5 - 4 + 1 = 2
    // max β₁ = 3, severity = 2/3 ≈ 0.67
    expect(detectEmergence(g, 0.5)).toBe(true);
    expect(detectEmergence(g, 0.8)).toBe(false);
  });
});

describe('Laman — Rigidity', () => {
  it('triangle should be rigid', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('a', 'c');
    expect(isRigid(g)).toBe(true);
  });

  it('triangle should be minimally rigid', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('a', 'c');
    expect(isMinimallyRigid(g)).toBe(true);
    expect(rigidMargin(g)).toBe(0); // 3 - (2*3 - 3) = 0
  });

  it('square should NOT be rigid (under-constrained)', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('c', 'd');
    g.addEdge('d', 'a');
    // 4 nodes, 4 edges → not rigid (needs 5)
    expect(isRigid(g)).toBe(false);
    expect(rigidMargin(g)).toBe(-1);
  });

  it('square with diagonal should be minimally rigid', () => {
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('b', 'c');
    g.addEdge('c', 'd');
    g.addEdge('d', 'a');
    g.addEdge('a', 'c');
    // 4 nodes, 5 edges → |E| = 2|V| - 3 = 5, all subgraphs sparse
    expect(isRigid(g)).toBe(true);
    expect(isMinimallyRigid(g)).toBe(true);
    expect(rigidMargin(g)).toBe(0);
  });

  it('K5 should be rigid', () => {
    const g = new ConstraintGraph();
    const nodes = ['a', 'b', 'c', 'd', 'e'];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        g.addEdge(nodes[i], nodes[j]);
      }
    }
    // K5: 5 nodes, 10 edges
    // 2n - 3 = 7, so 10 > 7 → rigid (over-braced)
    expect(isRigid(g)).toBe(true);
    expect(isMinimallyRigid(g)).toBe(false);
    expect(rigidMargin(g)).toBe(3);
  });

  it('two K4s sharing a vertex (HINGE) should NOT be rigid', () => {
    // Two rigid K4 subgraphs joined at a single shared vertex have an
    // extra rotational DOF around the hinge, so the union is flexible
    // despite having more than 2n-3 edges.
    // n = 7, m = 12, 2n - 3 = 11. Rigid by edge count, flexible by geometry.
    const g = new ConstraintGraph();
    const k4 = (vs: string[]) => {
      for (let i = 0; i < vs.length; i++)
        for (let j = i + 1; j < vs.length; j++) g.addEdge(vs[i], vs[j]);
    };
    k4(['a', 'b', 'c', 'd']);
    k4(['d', 'e', 'f', 'g']); // share 'd'
    expect(g.getNodes().length).toBe(7);
    expect(g.getEdgeList().length).toBe(12);
    expect(isRigid(g)).toBe(false);
    expect(isMinimallyRigid(g)).toBe(false);
    expect(rigidMargin(g)).toBe(1); // 12 - 11
  });

  it('K_{3,3} (Laman) should be minimally rigid', () => {
    // K_{3,3}: 6 nodes, 9 edges = 2*6 - 3. It is the smallest non-trivial
    // bipartite Laman graph and a canonical edge case for the pebble game.
    const g = new ConstraintGraph();
    for (const a of ['a1', 'a2', 'a3'])
      for (const b of ['b1', 'b2', 'b3']) g.addEdge(a, b);
    expect(g.getEdgeList().length).toBe(9);
    expect(isRigid(g)).toBe(true);
    expect(isMinimallyRigid(g)).toBe(true);
    expect(rigidMargin(g)).toBe(0);
  });

  it('K4 should be rigid but not minimally rigid (over-braced by 1)', () => {
    // K4 has 6 edges; 2*4 - 3 = 5. The 6th edge must be rejected by the
    // pebble game to keep the cover (2, 3)-sparse. This is the smallest
    // graph that exercises the sparsity-rejection path.
    const g = new ConstraintGraph();
    g.addEdge('a', 'b');
    g.addEdge('a', 'c');
    g.addEdge('a', 'd');
    g.addEdge('b', 'c');
    g.addEdge('b', 'd');
    g.addEdge('c', 'd');
    expect(isRigid(g)).toBe(true);
    expect(isMinimallyRigid(g)).toBe(false);
    expect(rigidMargin(g)).toBe(1);
  });

  it('banana: three triangles sharing one vertex should NOT be rigid', () => {
    // Three triangles pinned at a single vertex 'c'. Each triangle is
    // rigid internally, but they can rotate independently around c, so
    // the union is flexible. n = 7, m = 9, target = 11. Falls below
    // the edge-count floor — but we want a test that exercises the
    // edge-count short-circuit returning false.
    const g = new ConstraintGraph();
    g.addEdge('c', 'a1'); g.addEdge('c', 'b1'); g.addEdge('a1', 'b1');
    g.addEdge('c', 'a2'); g.addEdge('c', 'b2'); g.addEdge('a2', 'b2');
    g.addEdge('c', 'a3'); g.addEdge('c', 'b3'); g.addEdge('a3', 'b3');
    expect(isRigid(g)).toBe(false);
  });

  it('three K4s chained by single shared vertices (two hinges) should NOT be rigid', () => {
    // 3 K4s sharing vertices d and g only. 10 vertices, 18 edges,
    // 2n-3 = 17. Plenty of edges, but the two hinge joints make it flexible.
    const g = new ConstraintGraph();
    const k4 = (vs: string[]) => {
      for (let i = 0; i < vs.length; i++)
        for (let j = i + 1; j < vs.length; j++) g.addEdge(vs[i], vs[j]);
    };
    k4(['a', 'b', 'c', 'd']);
    k4(['d', 'e', 'f', 'g']);
    k4(['g', 'h', 'i', 'j']);
    expect(g.getNodes().length).toBe(10);
    expect(g.getEdgeList().length).toBe(18);
    expect(isRigid(g)).toBe(false);
  });
});

describe('Field — Continuous constraint field', () => {
  it('should read zero at empty field', () => {
    const f = new Field();
    expect(f.read(0, 0)).toBe(0);
  });

  it('should read non-zero near an embedding', () => {
    const f = new Field();
    f.embed('a', 0, 0, 1.0);
    const value = f.read(0, 0);
    expect(value).toBeGreaterThan(0);
  });

  it('should find gaps far from embeddings', () => {
    const f = new Field();
    f.embed('a', 0, 0, 1.0);
    f.embed('b', 10, 10, 1.0);
    const gaps = f.gaps(5);
    expect(gaps.length).toBeGreaterThan(0);
    // The gap furthest from both embeddings should have high score
    expect(gaps[0].score).toBeGreaterThan(0);
  });

  it('should return empty gap list for an empty field', () => {
    // Previously this returned (granularity+1)² entries with NaN x/y/score
    // because the bounding box was undefined. Empty input → empty output.
    const f = new Field();
    const gaps = f.gaps(5);
    expect(gaps).toEqual([]);
  });

  it('should produce (granularity+1)² sample points and sort biggest-gap first', () => {
    const f = new Field();
    f.embed('a', 0, 0, 1.0);
    f.embed('b', 10, 10, 1.0);
    const N = 5;
    const gaps = f.gaps(N);
    expect(gaps.length).toBe((N + 1) * (N + 1));
    // Sorted descending by score (biggest gap first). Check the ordering
    // invariant directly so a regression to "lowest first" fails loudly.
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i - 1].score).toBeGreaterThanOrEqual(gaps[i].score);
    }
    // The grid sample closest to an embedding (0,0) should be among the
    // smallest-scoring gaps (i.e. at the end of the sorted list), since
    // constraint coverage there is highest.
    const closest = gaps.reduce((best, g) =>
      Math.hypot(g.x - 0, g.y - 0) < Math.hypot(best.x - 0, best.y - 0) ? g : best
    );
    expect(closest.score).toBeLessThan(0.2);
  });

  it('should reject invalid embed inputs', () => {
    const f = new Field();
    expect(() => f.embed('a', 0, 0, 0)).toThrow();
    expect(() => f.embed('a', 0, 0, -1)).toThrow();
    expect(() => f.embed('a', 0, 0, NaN)).toThrow();
    expect(() => f.embed('a', 0, 0, Infinity)).toThrow();
    expect(() => f.embed('a', NaN, 0, 1)).toThrow();
    expect(() => f.embed('a', 0, Infinity, 1)).toThrow();
  });

  it('should reject non-positive-integer granularity', () => {
    const f = new Field();
    f.embed('a', 0, 0, 1.0);
    expect(() => f.gaps(0)).toThrow();
    expect(() => f.gaps(-1)).toThrow();
    expect(() => f.gaps(2.5)).toThrow();
  });

  it('read() at the embedding point equals the weight; far away is approx 0', () => {
    const f = new Field();
    f.embed('a', 1, 2, 3.0);
    // At the embedding: distSq = 0, exp(0) = 1, value = weight = 3.
    expect(f.read(1, 2)).toBeCloseTo(3.0, 6);
    // Very far away: contribution is essentially 0.
    expect(f.read(1000, 1000)).toBeCloseTo(0, 6);
  });
});
