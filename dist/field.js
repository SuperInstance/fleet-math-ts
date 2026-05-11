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
const DEFAULT_SIGMA = 1.0;
export class Field {
    embeddings = new Map();
    /**
     * Embed a constraint node at position (x, y) with given weight.
     * Weight scales the influence radius. Higher weight = wider influence.
     */
    embed(id, x, y, weight = 1.0) {
        this.embeddings.set(id, { x, y, weight });
    }
    /**
     * Read the constraint field strength at an arbitrary (x, y) position.
     *
     * Uses a sum of Gaussian RBFs:
     *   field(x, y) = Σ_i w_i * exp(-d_i² / (2 * σ² * w_i²))
     *
     * where d_i is the Euclidean distance to embedding i.
     * Returns a value in (0, ∞). Higher = more constraint coverage.
     */
    read(queryX, queryY) {
        if (this.embeddings.size === 0)
            return 0;
        let value = 0;
        for (const { x, y, weight } of this.embeddings.values()) {
            const dx = queryX - x;
            const dy = queryY - y;
            const distSq = dx * dx + dy * dy;
            const sigma = DEFAULT_SIGMA * weight;
            value += weight * Math.exp(-distSq / (2 * sigma * sigma));
        }
        return value;
    }
    /**
     * Find gaps (regions of low constraint coverage) by sampling the field
     * on a regular grid.
     *
     * @param granularity Number of divisions per axis. Higher = finer scan.
     * @returns Array of gap positions sorted by score (lowest first).
     */
    gaps(granularity = 10) {
        // Determine bounds
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        for (const { x, y } of this.embeddings.values()) {
            if (x < minX)
                minX = x;
            if (x > maxX)
                maxX = x;
            if (y < minY)
                minY = y;
            if (y > maxY)
                maxY = y;
        }
        // Pad bounds by 20%
        const padX = maxX === minX ? 1 : (maxX - minX) * 0.2;
        const padY = maxY === minY ? 1 : (maxY - minY) * 0.2;
        minX -= padX;
        maxX += padX;
        minY -= padY;
        maxY += padY;
        const gaps = [];
        const stepX = (maxX - minX) / granularity;
        const stepY = (maxY - minY) / granularity;
        let maxScore = -Infinity;
        for (let i = 0; i <= granularity; i++) {
            for (let j = 0; j <= granularity; j++) {
                const x = minX + i * stepX;
                const y = minY + j * stepY;
                const score = this.read(x, y);
                if (score > maxScore)
                    maxScore = score;
                gaps.push({ x, y, score });
            }
        }
        // Normalize scores so gap = 1 - normalizedScore
        // A gap score of 1.0 means no constraint coverage
        // A gap score of 0.0 means maximum constraint coverage
        if (maxScore > 0) {
            for (const g of gaps) {
                g.score = 1 - g.score / maxScore;
            }
        }
        // Sort by gap score descending (biggest gaps first)
        gaps.sort((a, b) => b.score - a.score);
        return gaps;
    }
}
//# sourceMappingURL=field.js.map