import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Market Data Helpers
export async function saveMarketData(data: InsertMarketData[]) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(marketData).values(data).onDuplicateKeyUpdate({
      set: {
        open: data[0]?.open,
        high: data[0]?.high,
        low: data[0]?.low,
        close: data[0]?.close,
        volume: data[0]?.volume,
      },
    });
  } catch (error) {
    console.error("[Database] Failed to save market data:", error);
  }
}

export async function getLatestMarketData(symbol: string, timeframe: string) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db
      .select()
      .from(marketData)
      .where(eq(marketData.symbol, symbol) && eq(marketData.timeframe, timeframe))
      .orderBy(desc(marketData.timestamp))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get market data:", error);
    return null;
  }
}

// Trade Signal Helpers
export async function createTradeSignal(signal: InsertTradeSignal) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(tradeSignals).values(signal);
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to create trade signal:", error);
    return null;
  }
}

export async function getActiveTradeSignals(userId: number) {
  const db = await getDb();
  if (!db) return [];
  try {
    return await db
      .select()
      .from(tradeSignals)
      .where(eq(tradeSignals.userId, userId) && eq(tradeSignals.status, "active"));
  } catch (error) {
    console.error("[Database] Failed to get active signals:", error);
    return [];
  }
}

// Risk Settings Helpers
export async function getRiskSettings(userId: number) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db
      .select()
      .from(riskSettings)
      .where(eq(riskSettings.userId, userId))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error("[Database] Failed to get risk settings:", error);
    return null;
  }
}

export async function createOrUpdateRiskSettings(settings: InsertRiskSettings) {
  const db = await getDb();
  if (!db) return null;
  try {
    await db.insert(riskSettings).values(settings).onDuplicateKeyUpdate({
      set: {
        riskPercentPerTrade: settings.riskPercentPerTrade,
        minRiskRewardRatio: settings.minRiskRewardRatio,
        maxTradesPerDay: settings.maxTradesPerDay,
        accountBalance: settings.accountBalance,
      },
    });
    return await getRiskSettings(settings.userId);
  } catch (error) {
    console.error("[Database] Failed to save risk settings:", error);
    return null;
  }
}

// Executed Trades Helpers
export async function createExecutedTrade(trade: InsertExecutedTrade) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(executedTrades).values(trade);
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to create executed trade:", error);
    return null;
  }
}

export async function getTradeHistory(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  try {
    return await db
      .select()
      .from(executedTrades)
      .where(eq(executedTrades.userId, userId))
      .orderBy(desc(executedTrades.createdAt))
      .limit(limit);
  } catch (error) {
    console.error("[Database] Failed to get trade history:", error);
    return [];
  }
}

// Webhook Events Helpers
export async function logWebhookEvent(event: InsertWebhookEvent) {
  const db = await getDb();
  if (!db) return null;
  try {
    const result = await db.insert(webhookEvents).values(event);
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to log webhook event:", error);
    return null;
  }
}

// Import required types
import { desc } from "drizzle-orm";
import {
  marketData,
  tradeSignals,
  riskSettings,
  executedTrades,
  webhookEvents,
  type InsertMarketData,
  type InsertTradeSignal,
  type InsertRiskSettings,
  type InsertExecutedTrade,
  type InsertWebhookEvent,
} from "../drizzle/schema";
