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
});
