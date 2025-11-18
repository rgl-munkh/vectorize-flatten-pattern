import { DistanceMetric, FeatureMethod } from "./types";

/**
 * Centralized configuration for the candle pattern comparison system
 */
export const CONFIG = {
    distanceMetric: "cosine" as DistanceMetric, // Weaviate default, explicitly set for clarity
    featureMethod: "ohlc" as FeatureMethod, // "ohlc" or "returns"
    retryAttempts: 3,
    retryDelayMs: 1000,
};

