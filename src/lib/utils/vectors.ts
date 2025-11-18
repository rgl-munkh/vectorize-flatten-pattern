import { CONFIG } from "../config";

/**
 * Z-score normalization: normalize to mean=0, std=1
 * This allows comparing shape/pattern regardless of price level
 */
export function normalizeShape(vector: number[]): number[] {
    const mean = vector.reduce((sum, val) => sum + val, 0) / vector.length;
    // Use sample variance (n-1) for better statistical accuracy
    const variance = vector.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (vector.length - 1);
    const std = Math.sqrt(variance);

    if (std === 0) return vector; // Avoid division by zero (all values are the same)

    return vector.map(val => (val - mean) / std);
}

/**
 * Calculate cosine distance between two vectors
 * Cosine distance = 1 - cosine_similarity
 * For normalized vectors, this measures shape similarity
 */
export function cosineDistance(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
        throw new Error(`Vector length mismatch: ${vecA.length} != ${vecB.length}`);
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        magnitudeA += vecA[i] * vecA[i];
        magnitudeB += vecB[i] * vecB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
        return 1; // Maximum distance if one vector is zero
    }

    const cosineSimilarity = dotProduct / (magnitudeA * magnitudeB);
    return Math.max(0, Math.min(2, 1 - cosineSimilarity));
}

/**
 * Calculate L2-squared distance (sum of squared differences)
 * Used when Weaviate is configured with l2-squared metric
 */
export function l2SquaredDistance(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
        throw new Error(`Vector length mismatch: ${vecA.length} != ${vecB.length}`);
    }

    let sumSquaredDiff = 0;
    for (let i = 0; i < vecA.length; i++) {
        const diff = vecA[i] - vecB[i];
        sumSquaredDiff += diff * diff;
    }
    return sumSquaredDiff;
}

/**
 * Calculate distance based on configured metric
 */
export function calculateDistance(vecA: number[], vecB: number[]): number {
    if (CONFIG.distanceMetric === "cosine") {
        return cosineDistance(vecA, vecB);
    } else {
        return l2SquaredDistance(vecA, vecB);
    }
}

