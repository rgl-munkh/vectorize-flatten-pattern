import { Candle } from "../types";

/**
 * Flatten candles using OHLC method (default)
 * Converts each candle to [open, high, low, close] array
 */
export function flattenCandles(candles: Candle[]): number[] {
    return candles.map((candle) => [candle.o, candle.h, candle.l, candle.c]).flat();
}

/**
 * Flatten candles using returns method: (close - open) / open per candle
 * This focuses on price movement direction and magnitude relative to opening price
 */
export function flattenCandlesAsReturns(candles: Candle[]): number[] {
    return candles.map((candle) => {
        if (candle.o === 0) return 0; // Avoid division by zero
        return (candle.c - candle.o) / candle.o;
    });
}

/**
 * Split candle array into a subset based on start and end indices
 */
export function splitCandles(candles: Candle[], startIndex: number, endIndex: number): Candle[] {
    return candles.slice(startIndex, endIndex + 1);
}

