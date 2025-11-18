'use client'
import { createChart, CandlestickSeries, LineSeries, ColorType, Time } from 'lightweight-charts';
import { useEffect, useRef, useState, useMemo } from 'react';
import { candleSetA, candleSetB, candleSetC, candleSetD } from '@/lib/candleData';
import { Candle } from '@/lib/types';
import { splitCandles } from '@/lib/utils/candles';

type CandleSetKey = 'A' | 'B' | 'C' | 'D';

const candleSets: Record<CandleSetKey, Candle[]> = {
  A: candleSetA,
  B: candleSetB,
  C: candleSetC,
  D: candleSetD,
};

type HalfSimilarityResult = {
  similarity: number;
  distance: number;
  method: string;
};

type SimilarityResults = {
  firstHalf: HalfSimilarityResult | null;
  secondHalf: HalfSimilarityResult | null;
  full: HalfSimilarityResult | null;
} | null;

export default function Home() {
  const [selectedSetA, setSelectedSetA] = useState<CandleSetKey>('C');
  const [selectedSetB, setSelectedSetB] = useState<CandleSetKey>('A');
  const [similarityResults, setSimilarityResults] = useState<SimilarityResults>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const chartContainerRefA = useRef<HTMLDivElement>(null);
  const chartContainerRefB = useRef<HTMLDivElement>(null);
  const chartRefA = useRef<ReturnType<typeof createChart> | null>(null);
  const chartRefB = useRef<ReturnType<typeof createChart> | null>(null);
  const seriesRefA = useRef<any>(null);
  const seriesRefB = useRef<any>(null);
  const lineSeriesRefA = useRef<any>(null);
  const lineSeriesRefB = useRef<any>(null);

  // Sort candle data by timestamp in ascending order (required by lightweight-charts)
  const sortCandlesByTime = (candles: Candle[]): Candle[] => {
    return [...candles].sort((a, b) => a.timestamp - b.timestamp);
  };

  // Helper function to get split timestamp (candle index 15) when >= 30 candles
  const getSplitTimestamp = (candles: Candle[]): Time | null => {
    if (candles.length < 30) return null;
    const sortedCandles = sortCandlesByTime(candles);
    if (sortedCandles.length <= 15) return null;
    return Math.floor(sortedCandles[15].timestamp / 1000) as Time;
  };

  // Helper function to get price range for vertical line
  const getPriceRange = (candles: Candle[]): { min: number; max: number } | null => {
    if (candles.length === 0) return null;
    const prices = candles.flatMap(c => [c.h, c.l]);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  };

  const currentDataA = sortCandlesByTime(candleSets[selectedSetA]);
  const currentDataB = sortCandlesByTime(candleSets[selectedSetB]);

  // Initialize charts
  useEffect(() => {
    if (!chartContainerRefA.current || !chartContainerRefB.current) return;

    // Chart A
    const chartA = createChart(chartContainerRefA.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#000000',
      },
      width: chartContainerRefA.current.clientWidth,
      height: 400,
    });
    chartA.timeScale().fitContent();
    chartRefA.current = chartA;

    const seriesA = chartA.addSeries(CandlestickSeries, {
      upColor: '#2962FF',
      downColor: '#FF3B30',
      borderVisible: false,
      wickUpColor: '#2962FF',
      wickDownColor: '#FF3B30',
    });
    seriesRefA.current = seriesA;

    // Create line series for vertical divider line (Chart A)
    const lineSeriesA = chartA.addSeries(LineSeries, {
      color: '#3b82f6',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    lineSeriesRefA.current = lineSeriesA;

    // Chart B
    const chartB = createChart(chartContainerRefB.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#000000',
      },
      width: chartContainerRefB.current.clientWidth,
      height: 400,
    });
    chartB.timeScale().fitContent();
    chartRefB.current = chartB;

    const seriesB = chartB.addSeries(CandlestickSeries, {
      upColor: '#2962FF',
      downColor: '#FF3B30',
      borderVisible: false,
      wickUpColor: '#2962FF',
      wickDownColor: '#FF3B30',
    });
    seriesRefB.current = seriesB;

    // Create line series for vertical divider line (Chart B)
    const lineSeriesB = chartB.addSeries(LineSeries, {
      color: '#3b82f6',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    lineSeriesRefB.current = lineSeriesB;

    const handleResizeA = () => {
      if (chartRefA.current && chartContainerRefA.current) {
        chartRefA.current.applyOptions({ width: chartContainerRefA.current.clientWidth });
      }
    };

    const handleResizeB = () => {
      if (chartRefB.current && chartContainerRefB.current) {
        chartRefB.current.applyOptions({ width: chartContainerRefB.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResizeA);
    window.addEventListener('resize', handleResizeB);

    return () => {
      window.removeEventListener('resize', handleResizeA);
      window.removeEventListener('resize', handleResizeB);
      chartA.remove();
      chartB.remove();
    };
  }, []);

  // Update chart data when selections change
  useEffect(() => {
    if (seriesRefA.current && currentDataA) {
      seriesRefA.current.setData(
        currentDataA.map(d => ({
          open: d.o,
          high: d.h,
          low: d.l,
          close: d.c,
          time: Math.floor(d.timestamp / 1000) as Time,
        }))
      );

      // Add vertical divider line if >= 30 candles using line series overlay
      const splitTime = getSplitTimestamp(currentDataA);
      const priceRange = getPriceRange(currentDataA);

      if (splitTime !== null && priceRange && lineSeriesRefA.current) {
        // Create vertical line by adding two points with minimal time difference
        // Using 1 second difference to create a near-vertical line
        lineSeriesRefA.current.setData([
          { time: splitTime, value: priceRange.min },
          { time: (splitTime as number) + 1, value: priceRange.max },
        ]);
      } else if (lineSeriesRefA.current) {
        // Clear the line series if not enough candles
        lineSeriesRefA.current.setData([]);
      }

      if (chartRefA.current) {
        chartRefA.current.timeScale().fitContent();
      }
    }
  }, [currentDataA]);

  useEffect(() => {
    if (seriesRefB.current && currentDataB) {
      seriesRefB.current.setData(
        currentDataB.map(d => ({
          open: d.o,
          high: d.h,
          low: d.l,
          close: d.c,
          time: Math.floor(d.timestamp / 1000) as Time,
        }))
      );

      // Add vertical divider line if >= 30 candles using line series overlay
      const splitTime = getSplitTimestamp(currentDataB);
      const priceRange = getPriceRange(currentDataB);

      if (splitTime !== null && priceRange && lineSeriesRefB.current) {
        // Create vertical line by adding two points with minimal time difference
        // Using 1 second difference to create a near-vertical line
        lineSeriesRefB.current.setData([
          { time: splitTime, value: priceRange.min },
          { time: (splitTime as number) + 1, value: priceRange.max },
        ]);
      } else if (lineSeriesRefB.current) {
        // Clear the line series if not enough candles
        lineSeriesRefB.current.setData([]);
      }

      if (chartRefB.current) {
        chartRefB.current.timeScale().fitContent();
      }
    }
  }, [currentDataB]);

  const handleCompare = async () => {
    setIsLoading(true);
    setError(null);
    setSimilarityResults(null);

    // Validate that both sets have at least 30 candles for half-by-half comparison
    const hasEnoughForHalves = currentDataA.length >= 30 && currentDataB.length >= 30;

    try {
      const promises: Promise<Response>[] = [];

      // Always compare full sequences
      promises.push(
        fetch('/api/compare', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            candlesA: currentDataA,
            candlesB: currentDataB,
          }),
        })
      );

      let firstHalfResult: HalfSimilarityResult | null = null;
      let secondHalfResult: HalfSimilarityResult | null = null;

      // If we have enough candles, also compare halves
      if (hasEnoughForHalves) {
        const dataA_first = splitCandles(currentDataA, 0, 14);
        const dataA_second = splitCandles(currentDataA, 15, 29);
        const dataB_first = splitCandles(currentDataB, 0, 14);
        const dataB_second = splitCandles(currentDataB, 15, 29);

        promises.push(
          fetch('/api/compare', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              candlesA: dataA_first,
              candlesB: dataB_first,
            }),
          }),
          fetch('/api/compare', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              candlesA: dataA_second,
              candlesB: dataB_second,
            }),
          })
        );
      }

      // Execute all API calls in parallel
      const responses = await Promise.all(promises);

      // Check for errors
      for (const response of responses) {
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to compare sequences');
        }
      }

      // Parse results
      const fullResult = await responses[0].json();

      if (hasEnoughForHalves) {
        firstHalfResult = await responses[1].json();
        secondHalfResult = await responses[2].json();
      }

      setSimilarityResults({
        firstHalf: firstHalfResult,
        secondHalf: secondHalfResult,
        full: fullResult,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to get similarity color
  const getSimilarityColor = (similarity: number): string => {
    if (similarity >= 70) return 'text-green-600';
    if (similarity >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Helper function to get similarity bg color
  const getSimilarityBgColor = (similarity: number): string => {
    if (similarity >= 70) return 'bg-green-100';
    if (similarity >= 40) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  // Helper function to get best match
  const getBestMatch = (results: SimilarityResults): HalfSimilarityResult | null => {
    if (!results) return null;
    const allResults = [results.full, results.firstHalf, results.secondHalf].filter(Boolean) as HalfSimilarityResult[];
    if (allResults.length === 0) return null;
    return allResults.reduce((best, current) =>
      current.similarity > best.similarity ? current : best
    );
  };

  const bestMatch = useMemo(() => getBestMatch(similarityResults), [similarityResults]);

  const renderResultCard = (title: string, result: HalfSimilarityResult, description?: string) => {
    const isBestMatch = bestMatch === result;
    const similarityColor = getSimilarityColor(result.similarity);
    const bgColor = getSimilarityBgColor(result.similarity);

    return (
      <div className={`bg-white border-2 rounded-lg p-5 shadow-md transition-all duration-200 hover:shadow-lg ${isBestMatch ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'
        }`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-gray-800 mb-1">{title}</h3>
            {description && (
              <p className="text-xs text-gray-500">{description}</p>
            )}
          </div>
          {isBestMatch && (
            <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
              Best Match
            </span>
          )}
        </div>

        <div className="space-y-3">
          {/* Similarity with progress bar */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Similarity</span>
              <span className={`text-2xl font-bold ${similarityColor}`}>
                {result.similarity.toFixed(2)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${bgColor}`}
                style={{ width: `${result.similarity}%` }}
              >
                <div className={`h-full rounded-full ${result.similarity >= 70 ? 'bg-green-500' :
                  result.similarity >= 40 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`} />
              </div>
            </div>
          </div>

          {/* Distance */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-xs text-gray-600">Distance</span>
            <span className="text-sm font-mono text-gray-700 font-medium">{result.distance.toFixed(4)}</span>
          </div>

          {/* Method */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Method</span>
            <span className="text-xs px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md font-medium">
              {result.method}
            </span>
          </div>
        </div>
      </div>
    );
  };

  // Helper to calculate chart statistics
  const getChartStats = (candles: Candle[]) => {
    if (candles.length === 0) return null;
    const prices = candles.flatMap(c => [c.h, c.l]);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avg = prices.reduce((sum, p) => sum + p, 0) / prices.length;
    const firstTimestamp = Math.min(...candles.map(c => c.timestamp));
    const lastTimestamp = Math.max(...candles.map(c => c.timestamp));

    return { min, max, avg, firstTimestamp, lastTimestamp, count: candles.length };
  };

  const statsA = useMemo(() => getChartStats(currentDataA), [currentDataA]);
  const statsB = useMemo(() => getChartStats(currentDataB), [currentDataB]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {/* Controls */}
        <div className="bg-white rounded-xl shadow-md p-5 mb-6 border border-gray-200">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="setA" className="text-sm font-semibold text-gray-700">
                Chart A:
              </label>
              <select
                id="setA"
                value={selectedSetA}
                onChange={(e) => setSelectedSetA(e.target.value as CandleSetKey)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                aria-label="Select candle set for Chart A"
              >
                <option value="A">Set A ({candleSetA.length} candles)</option>
                <option value="B">Set B ({candleSetB.length} candles)</option>
                <option value="C">Set C ({candleSetC.length} candles)</option>
                <option value="D">Set D ({candleSetD.length} candles)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="setB" className="text-sm font-semibold text-gray-700">
                Chart B:
              </label>
              <select
                id="setB"
                value={selectedSetB}
                onChange={(e) => setSelectedSetB(e.target.value as CandleSetKey)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                aria-label="Select candle set for Chart B"
              >
                <option value="A">Set A ({candleSetA.length} candles)</option>
                <option value="B">Set B ({candleSetB.length} candles)</option>
                <option value="C">Set C ({candleSetC.length} candles)</option>
                <option value="D">Set D ({candleSetD.length} candles)</option>
              </select>
            </div>
            <button
              onClick={handleCompare}
              disabled={isLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 shadow-sm hover:shadow-md"
              aria-label="Compare selected candle sets"
            >
              {isLoading ? 'Comparing...' : 'Compare Patterns'}
            </button>
            {similarityResults && (
              <button
                onClick={() => setSimilarityResults(null)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition-all focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
                aria-label="Clear results"
              >
                Clear Results
              </button>
            )}
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Chart A (Set {selectedSetA})
              </h2>
              {statsA && isClient && (
                <div className="text-xs text-gray-500 space-x-3">
                  <span>{statsA.count} candles</span>
                </div>
              )}
            </div>
            {statsA && isClient && (
              <div className="grid grid-cols-3 gap-2 mb-4 text-xs">
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Min</div>
                  <div className="font-semibold text-gray-700">{statsA.min.toFixed(2)}</div>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Max</div>
                  <div className="font-semibold text-gray-700">{statsA.max.toFixed(2)}</div>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Avg</div>
                  <div className="font-semibold text-gray-700">{statsA.avg.toFixed(2)}</div>
                </div>
              </div>
            )}
            <div ref={chartContainerRefA} className="w-full" />
          </div>
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Chart B (Set {selectedSetB})
              </h2>
              {statsB && isClient && (
                <div className="text-xs text-gray-500 space-x-3">
                  <span>{statsB.count} candles</span>
                </div>
              )}
            </div>
            {statsB && isClient && (
              <div className="grid grid-cols-3 gap-2 mb-4 text-xs">
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Min</div>
                  <div className="font-semibold text-gray-700">{statsB.min.toFixed(2)}</div>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Max</div>
                  <div className="font-semibold text-gray-700">{statsB.max.toFixed(2)}</div>
                </div>
                <div className="bg-gray-50 p-2 rounded">
                  <div className="text-gray-500">Avg</div>
                  <div className="font-semibold text-gray-700">{statsB.avg.toFixed(2)}</div>
                </div>
              </div>
            )}
            <div ref={chartContainerRefB} className="w-full" />
          </div>
        </div>

        {/* Empty State */}
        {!similarityResults && !error && (
          <div className="bg-white rounded-xl shadow-md p-8 border border-gray-200 text-center">
            <div className="max-w-md mx-auto">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Ready to Compare Patterns
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Select two candle sets above and click "Compare Patterns" to analyze their similarity.
                The comparison will show full sequence similarity and, if available, half-by-half analysis.
              </p>
              <div className="text-xs text-gray-500 space-y-1">
                <p>• Full sequence: Compares entire candle patterns</p>
                <p>• First half (0-14): Compares first 15 candles</p>
                <p>• Second half (15-29): Compares last 15 candles</p>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {similarityResults && (
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200 transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Comparison Results</h2>
              <div className="text-xs text-gray-500">
                {similarityResults.full && similarityResults.firstHalf && similarityResults.secondHalf
                  ? 'Full + Half Analysis'
                  : 'Full Analysis'}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {similarityResults.full && renderResultCard(
                'Full Sequence',
                similarityResults.full,
                'Complete pattern comparison'
              )}
              {similarityResults.firstHalf && renderResultCard(
                'First Half (0-14)',
                similarityResults.firstHalf,
                'First 15 candles comparison'
              )}
              {similarityResults.secondHalf && renderResultCard(
                'Second Half (15-29)',
                similarityResults.secondHalf,
                'Last 15 candles comparison'
              )}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 bg-red-50 border-2 border-red-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-800 mb-1">Error</h3>
                <p className="text-red-600 text-sm">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-4 text-red-600 hover:text-red-800 text-sm font-medium"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
            {error.includes('Failed') && (
              <button
                onClick={handleCompare}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
              >
                Retry Comparison
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
