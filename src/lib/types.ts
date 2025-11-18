/**
 * Type definitions for candle pattern comparison system
 */

export type Candle = {
    h: number;
    c: number;
    l: number;
    timestamp: number;
    o: number;
    v?: number;
};

export type CandleSequence = {
    sequenceId: string;
    label: string;
};

export type DistanceMetric = "cosine" | "l2-squared";

export type FeatureMethod = "ohlc" | "returns";

export type CollectionType = any; // Type for Weaviate collection - using any to avoid complex generic type issues

export type DistanceStatistics = {
    min: number;
    max: number;
    mean: number;
    median: number;
    p50: number;
    p90: number;
    p95: number;
};

export type ComparisonResult = {
    distance: number;
    method: "weaviate" | "fallback";
};

