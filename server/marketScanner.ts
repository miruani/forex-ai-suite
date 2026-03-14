/**
 * Market Scanner Service
 * Automatically scans all assets every 15 minutes for trading opportunities
 * Uses AI to analyze market conditions and generate trade signals
 */

import { getDb } from "./db";
import { marketData, tradeSignals } from "../drizzle/schema";
import { getForexQuote, getCryptoQuote, getCommodityQuote } from "./marketDataService";
import { analyzeMarket, generateTradeReasoning } from "./aiAnalysisEngine";
import { getRiskSettings } from "./db";
import { eq } from "drizzle-orm";

interface ScanResult {
  symbol: string;
  signal: {
    bias: "bullish" | "bearish" | "neutral";
    entryPrice: number;
    stopLoss: number;
    takeProfitTarget1: number;
    riskRewardRatio: number;
    confidence: "low" | "medium" | "high";
    reasoning: string;
  } | null;
}

/**
 * Scan all assets for trading opportunities
 */
export async function scanAllAssets(userId: number): Promise<ScanResult[]> {
  const results: ScanResult[] = [];

  // All assets to scan
  const assets = [
    // Forex pairs
    { symbol: "EUR/USD", type: "forex" },
    { symbol: "GBP/USD", type: "forex" },
    { symbol: "USD/JPY", type: "forex" },
    { symbol: "USD/CHF", type: "forex" },
    { symbol: "AUD/USD", type: "forex" },
    { symbol: "USD/CAD", type: "forex" },
    { symbol: "NZD/USD", type: "forex" },
    // Cryptocurrencies
    { symbol: "BTC/USD", type: "crypto" },
    { symbol: "ETH/USD", type: "crypto" },
    { symbol: "SOL/USD", type: "crypto" },
    { symbol: "BNB/USD", type: "crypto" },
    // Commodities
    { symbol: "XAU/USD", type: "commodity" }, // Gold
    { symbol: "CL", type: "commodity" }, // Oil
  ];

  console.log(`[Market Scanner] Starting scan of ${assets.length} assets...`);

  for (const asset of assets) {
    try {
      // Fetch current market data based on asset type
      let marketQuote = null;
      if (asset.type === "forex") {
        // Convert EUR/USD to EURUSD format
        const symbol = asset.symbol.replace("/", "");
        marketQuote = await getForexQuote(symbol);
      } else if (asset.type === "crypto") {
        // Convert BTC/USD to BTCUSD format
        const symbol = asset.symbol.replace("/", "");
        marketQuote = await getCryptoQuote(symbol);
      } else if (asset.type === "commodity") {
        marketQuote = await getCommodityQuote(asset.symbol);
      }

      if (!marketQuote) {
        console.warn(`[Market Scanner] No data for ${asset.symbol}`);
        continue;
      }

      // Analyze the market using AI
      const analysis = await analyzeMarket({
        symbol: asset.symbol,
        currentPrice: marketQuote.price,
        dailyTrend: "bullish", // This would come from technical analysis
        fourHourStructure: "Higher highs and higher lows",
        oneHourStructure: "Consolidation",
        fifteenMinStructure: "Breakout setup",
        technicalIndicators: {
          sma20: marketQuote.price * 0.99,
          sma50: marketQuote.price * 0.98,
          sma200: marketQuote.price * 0.97,
          rsi: 55,
          macdLine: 0.5,
          macdSignal: 0.4,
          atr: marketQuote.price * 0.01,
        },
      });

      if (analysis && analysis.confidence !== "low") {
        results.push({
          symbol: asset.symbol,
          signal: {
            bias: analysis.bias,
            entryPrice: analysis.entryPrice,
            stopLoss: analysis.stopLoss,
            takeProfitTarget1: analysis.takeProfitTarget1,
            riskRewardRatio: analysis.riskRewardRatio,
            confidence: analysis.confidence,
            reasoning: analysis.reasoning,
          },
        });

        console.log(`[Market Scanner] ✅ Signal found for ${asset.symbol}: ${analysis.bias.toUpperCase()}`);
      } else {
        results.push({
          symbol: asset.symbol,
          signal: null,
        });
      }

      // Add small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`[Market Scanner] Error scanning ${asset.symbol}:`, error);
      results.push({
        symbol: asset.symbol,
        signal: null,
      });
    }
  }

  console.log(`[Market Scanner] Scan complete. Found ${results.filter((r) => r.signal).length} signals.`);

  return results;
}

/**
 * Save scan results to database
 */
export async function saveScanResults(userId: number, results: ScanResult[]): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.error("[Market Scanner] Database connection failed");
    return;
  }

  try {
    for (const result of results) {
      if (result.signal) {
        // Calculate risk and reward amounts
        const riskAmount = Math.abs(result.signal.entryPrice - result.signal.stopLoss);
        const rewardAmount = Math.abs(result.signal.takeProfitTarget1 - result.signal.entryPrice);

        // Create trade signal
        await db.insert(tradeSignals).values({
          userId,
          symbol: result.symbol,
          bias: result.signal.bias,
          entryPrice: result.signal.entryPrice.toString(),
          stopLoss: result.signal.stopLoss.toString(),
          takeProfitTarget1: result.signal.takeProfitTarget1.toString(),
          riskAmount: riskAmount.toString(),
          rewardAmount: rewardAmount.toString(),
          riskRewardRatio: result.signal.riskRewardRatio.toString(),
          confidence: result.signal.confidence,
          reasoning: result.signal.reasoning,
          status: "pending",
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any);
      }
    }

    console.log(`[Market Scanner] Saved ${results.filter((r) => r.signal).length} signals to database`);
  } catch (error) {
    console.error("[Market Scanner] Error saving results:", error);
  }
}

/**
 * Run a complete market scan
 */
export async function runMarketScan(userId: number): Promise<ScanResult[]> {
  try {
    const results = await scanAllAssets(userId);
    await saveScanResults(userId, results);
    return results;
  } catch (error) {
    console.error("[Market Scanner] Error running market scan:", error);
    return [];
  }
}
