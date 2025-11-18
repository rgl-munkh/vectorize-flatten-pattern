import { CONFIG } from "../config";
import { DistanceStatistics } from "../types";
import { normalizeShape } from "./vectors";

/**
 * Analyze distance distribution from sample queries
 * Returns statistics including quantiles for calibration
 */
export function analyzeDistanceDistribution(distances: number[]): DistanceStatistics {
    const sorted = [...distances].sort((a, b) => a - b);
    const len = sorted.length;

    return {
        min: sorted[0],
        max: sorted[len - 1],
        mean: distances.reduce((sum, d) => sum + d, 0) / len,
        median: sorted[Math.floor(len / 2)],
        p50: sorted[Math.floor(len * 0.5)],
        p90: sorted[Math.floor(len * 0.9)],
        p95: sorted[Math.floor(len * 0.95)],
    };
}

/**
 * Converts distance to similarity percentage with calibrated scale
 * For cosine distance: range is [0, 2] where 0 = identical, 2 = opposite
 * Scale is calibrated based on distance distribution statistics
 */
export function distanceToSimilarityPercent(
    distance: number,
    calibratedScale?: number
): number {
    // If no calibrated scale provided, use default based on distance metric
    const scale = calibratedScale || (CONFIG.distanceMetric === "cosine" ? 1.0 : 100);

    if (CONFIG.distanceMetric === "cosine") {
        // Cosine distance: 0 = identical, 2 = opposite
        const normalizedSimilarity = 1 - (distance / 2);
        return Math.max(0, Math.min(100, normalizedSimilarity * 100));
    } else {
        // L2-squared: use inverse relationship with scale
        const percent = 100 / (1 + distance / scale);
        return Math.max(0, Math.min(100, percent));
    }
}

