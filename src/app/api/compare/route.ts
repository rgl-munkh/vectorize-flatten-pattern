import { NextRequest, NextResponse } from "next/server";
import { CONFIG } from "@/lib/config";
import { Candle } from "@/lib/types";
import { flattenCandles, flattenCandlesAsReturns } from "@/lib/utils/candles";
import { normalizeShape, calculateDistance } from "@/lib/utils/vectors";
import { distanceToSimilarityPercent } from "@/lib/utils/similarity";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { candlesA, candlesB } = body;

        // Validate input
        if (!Array.isArray(candlesA) || !Array.isArray(candlesB)) {
            return NextResponse.json(
                { error: "Both candlesA and candlesB must be arrays" },
                { status: 400 }
            );
        }

        if (candlesA.length === 0 || candlesB.length === 0) {
            return NextResponse.json(
                { error: "Candle arrays cannot be empty" },
                { status: 400 }
            );
        }

        // Validate candle structure
        const validateCandle = (candle: any): candle is Candle => {
            return (
                typeof candle === "object" &&
                typeof candle.o === "number" &&
                typeof candle.h === "number" &&
                typeof candle.l === "number" &&
                typeof candle.c === "number" &&
                typeof candle.timestamp === "number"
            );
        };

        if (!candlesA.every(validateCandle) || !candlesB.every(validateCandle)) {
            return NextResponse.json(
                { error: "Invalid candle structure. Each candle must have o, h, l, c, and timestamp" },
                { status: 400 }
            );
        }

        // Flatten candles based on configured feature method
        const flattenFn = CONFIG.featureMethod === "returns" ? flattenCandlesAsReturns : flattenCandles;
        const vecA_raw = flattenFn(candlesA as Candle[]);
        const vecB_raw = flattenFn(candlesB as Candle[]);

        // Normalize for shape comparison (z-score normalization)
        const vecA = normalizeShape(vecA_raw);
        const vecB = normalizeShape(vecB_raw);

        // Calculate distance using fallback method (direct calculation, no Weaviate)
        const distance = calculateDistance(vecA, vecB);

        // Convert distance to similarity percentage
        const similarity = distanceToSimilarityPercent(distance);

        return NextResponse.json({
            similarity: Math.round(similarity * 100) / 100, // Round to 2 decimal places
            distance: Math.round(distance * 10000) / 10000, // Round to 4 decimal places
            method: "fallback",
        });
    } catch (error) {
        console.error("Error calculating similarity:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Internal server error" },
            { status: 500 }
        );
    }
}

