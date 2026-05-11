/** Shared types for fleet-math */
export interface Edge {
    u: string;
    v: string;
    weight: number;
}
export interface Cycle {
    edges: [string, string][];
    holonomy: number;
}
export interface Violation {
    cycle: [string, string][];
    holonomy: number;
}
export interface ConsensusResult {
    consensus: boolean;
    violations: Violation[];
}
export interface Gap {
    x: number;
    y: number;
    score: number;
}
//# sourceMappingURL=types.d.ts.map