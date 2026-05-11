/**
 * Field — Continuous constraint field
 *
 * Embeds discrete constraint nodes into a continuous 2D field using
 * Gaussian radial basis functions. This enables querying constraint
 * strength at arbitrary (x, y) positions and finding gaps (regions
 * of low constraint coverage).
 *
 * Think of it as a "radar" for constraint topology — continuous
 * version of the discrete ConstraintGraph.
 */
import { Gap } from './types';
export declare class Field {
    private embeddings;
    /**
     * Embed a constraint node at position (x, y) with given weight.
     * Weight scales the influence radius. Higher weight = wider influence.
     */
    embed(id: string, x: number, y: number, weight?: number): void;
    /**
     * Read the constraint field strength at an arbitrary (x, y) position.
     *
     * Uses a sum of Gaussian RBFs:
     *   field(x, y) = Σ_i w_i * exp(-d_i² / (2 * σ² * w_i²))
     *
     * where d_i is the Euclidean distance to embedding i.
     * Returns a value in (0, ∞). Higher = more constraint coverage.
     */
    read(queryX: number, queryY: number): number;
    /**
     * Find gaps (regions of low constraint coverage) by sampling the field
     * on a regular grid.
     *
     * @param granularity Number of divisions per axis. Higher = finer scan.
     * @returns Array of gap positions sorted by score (lowest first).
     */
    gaps(granularity?: number): Gap[];
}
//# sourceMappingURL=field.d.ts.map