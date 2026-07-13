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

interface Embedding {
  x: number;
  y: number;
  weight: number;
}

const DEFAULT_SIGMA = 1.0;

export class Field {
  private embeddings: Map<string, Embedding> = new Map();

  /**
   * Embed a constraint node at position (x, y) with given weight.
   * Weight scales the influence radius. Higher weight = wider influence.
   *
   * Weight must be a finite, strictly positive number. A non-positive
   * or non-finite weight makes the Gaussian denominator non-positive
   * or non-finite, which silently corrupts the field (negative values,
   * NaN, Infinity). Reject early so callers see the bad input directly.
   */
  embed(id: string, x: number, y: number, weight: number = 1.0): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(
        `Field.embed: coordinates must be finite; got (${x}, ${y}) for id ${JSON.stringify(id)}`
      );
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(
        `Field.embed: weight must be a finite, positive number; got ${weight} for id ${JSON.stringify(id)}`
      );
    }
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
  read(queryX: number, queryY: number): number {
    if (this.embeddings.size === 0) return 0;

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
   * on a regular (granularity+1) × (granularity+1) grid that spans the
   * embeddings' bounding box, padded by 20% on each axis.
   *
   * @param granularity Number of subdivisions per axis. The grid has
   *                   (granularity + 1)² sample points — i.e.
   *                   granularity = 20 yields a 21 × 21 grid (441 pts).
   * @returns Array of gap positions sorted by gap score descending
   *          (biggest gaps first; gaps[0] is the largest). Returns an
   *          empty array if no embeddings have been added, since the
   *          bounding box is undefined in that case.
   */
  gaps(granularity: number = 10): Gap[] {
    if (this.embeddings.size === 0) return [];
    if (!Number.isInteger(granularity) || granularity < 1) {
      throw new Error(
        `Field.gaps: granularity must be a positive integer; got ${granularity}`
      );
    }

    // Determine bounds
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const { x, y } of this.embeddings.values()) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    // Pad bounds by 20%
    const padX = maxX === minX ? 1 : (maxX - minX) * 0.2;
    const padY = maxY === minY ? 1 : (maxY - minY) * 0.2;
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    const gaps: Gap[] = [];
    const stepX = (maxX - minX) / granularity;
    const stepY = (maxY - minY) / granularity;

    let maxScore = -Infinity;

    for (let i = 0; i <= granularity; i++) {
      for (let j = 0; j <= granularity; j++) {
        const x = minX + i * stepX;
        const y = minY + j * stepY;
        const score = this.read(x, y);
        if (score > maxScore) maxScore = score;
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
