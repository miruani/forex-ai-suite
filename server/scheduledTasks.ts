/**
 * Scheduled Tasks Service
 * Runs market scans and other periodic tasks
 */

import { runMarketScan } from "./marketScanner";
import { sendTradeSignal, sendTestMessage } from "./telegramBot";
import { getDb } from "./db";
import { tradeSignals } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

// Store for scheduled intervals
const scheduledIntervals: Map<string, NodeJS.Timeout> = new Map();

/**
 * Start the market scanner that runs every 15 minutes
 */
export async function startMarketScanSchedule(userId: number, telegramChatId?: string): Promise<void> {
  const taskId = `market-scan-${userId}`;

  // Clear existing interval if any
  if (scheduledIntervals.has(taskId)) {
    clearInterval(scheduledIntervals.get(taskId));
  }

  console.log(`[Scheduled Tasks] Starting market scan for user ${userId}`);

  // Run immediately on start
  await runScanAndNotify(userId, telegramChatId);

  // Then run every 15 minutes (900,000 milliseconds)
  const interval = setInterval(async () => {
    console.log(`[Scheduled Tasks] Running market scan for user ${userId}`);
    await runScanAndNotify(userId, telegramChatId);
  }, 15 * 60 * 1000); // 15 minutes

  scheduledIntervals.set(taskId, interval);
  console.log(`[Scheduled Tasks] Market scan scheduled every 15 minutes for user ${userId}`);
}

/**
 * Run market scan and send notifications
 */
async function runScanAndNotify(userId: number, telegramChatId?: string): Promise<void> {
  try {
    // Run the market scan
    const results = await runMarketScan(userId);

    // Get new signals from database
    const db = await getDb();
    if (!db) {
      console.error("[Scheduled Tasks] Database connection failed");
      return;
    }

    // Get signals created in the last few minutes
    const newSignals = await db
      .select()
      .from(tradeSignals)
      .where(and(eq(tradeSignals.userId, userId), eq(tradeSignals.status, "pending")))
      .limit(10);

    // Send each signal to Telegram if chat ID is provided
    if (telegramChatId && newSignals.length > 0) {
      for (const signal of newSignals) {
        const sent = await sendTradeSignal(telegramChatId, {
          symbol: signal.symbol,
          bias: signal.bias as "bullish" | "bearish" | "neutral",
          entryPrice: parseFloat(signal.entryPrice),
          stopLoss: parseFloat(signal.stopLoss),
          takeProfitTarget1: parseFloat(signal.takeProfitTarget1),
          riskRewardRatio: parseFloat(signal.riskRewardRatio),
          confidence: signal.confidence as "low" | "medium" | "high",
          reasoning: signal.reasoning || "AI analysis complete",
        });

        if (sent) {
          console.log(`[Scheduled Tasks] Signal sent to Telegram for ${signal.symbol}`);
        }
      }
    }

    console.log(`[Scheduled Tasks] Scan complete. Found ${newSignals.length} new signals.`);
  } catch (error) {
    console.error("[Scheduled Tasks] Error in scan and notify:", error);
  }
}

/**
 * Stop the market scanner
 */
export function stopMarketScanSchedule(userId: number): void {
  const taskId = `market-scan-${userId}`;

  if (scheduledIntervals.has(taskId)) {
    clearInterval(scheduledIntervals.get(taskId));
    scheduledIntervals.delete(taskId);
    console.log(`[Scheduled Tasks] Stopped market scan for user ${userId}`);
  }
}

/**
 * Get all active scheduled tasks
 */
export function getActiveSchedules(): string[] {
  const keys: string[] = [];
  scheduledIntervals.forEach((_, key) => {
    keys.push(key);
  });
  return keys;
}

/**
 * Stop all scheduled tasks
 */
export function stopAllSchedules(): void {
  scheduledIntervals.forEach((interval, taskId) => {
    clearInterval(interval);
    console.log(`[Scheduled Tasks] Stopped ${taskId}`);
  });
  scheduledIntervals.clear();
  console.log("[Scheduled Tasks] All scheduled tasks stopped");
}
