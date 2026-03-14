import { decimal, int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Market Data - Real-time prices and OHLCV data
export const marketData = mysqlTable("market_data", {
  id: int("id").autoincrement().primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(), // EUR/USD, BTC/USD, XAU/USD, etc.
  assetType: mysqlEnum("assetType", ["forex", "crypto", "commodity"]).notNull(),
  timestamp: timestamp("timestamp").notNull(),
  open: decimal("open", { precision: 18, scale: 8 }).notNull(),
  high: decimal("high", { precision: 18, scale: 8 }).notNull(),
  low: decimal("low", { precision: 18, scale: 8 }).notNull(),
  close: decimal("close", { precision: 18, scale: 8 }).notNull(),
  volume: decimal("volume", { precision: 20, scale: 2 }),
  timeframe: varchar("timeframe", { length: 10 }).notNull(), // 1m, 5m, 15m, 1h, 4h, 1d
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  symbolTimeframeIdx: index("symbol_timeframe_idx").on(table.symbol, table.timeframe),
  timestampIdx: index("timestamp_idx").on(table.timestamp),
}));

export type MarketData = typeof marketData.$inferSelect;
export type InsertMarketData = typeof marketData.$inferInsert;

// Technical Indicators - Pre-calculated indicators for analysis
export const technicalIndicators = mysqlTable("technical_indicators", {
  id: int("id").autoincrement().primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  timeframe: varchar("timeframe", { length: 10 }).notNull(),
  timestamp: timestamp("timestamp").notNull(),
  sma20: decimal("sma20", { precision: 18, scale: 8 }),
  sma50: decimal("sma50", { precision: 18, scale: 8 }),
  sma200: decimal("sma200", { precision: 18, scale: 8 }),
  rsi: decimal("rsi", { precision: 5, scale: 2 }),
  macdLine: decimal("macdLine", { precision: 18, scale: 8 }),
  macdSignal: decimal("macdSignal", { precision: 18, scale: 8 }),
  macdHistogram: decimal("macdHistogram", { precision: 18, scale: 8 }),
  atr: decimal("atr", { precision: 18, scale: 8 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  symbolTimeframeIdx: index("indicators_symbol_timeframe_idx").on(table.symbol, table.timeframe),
}));

export type TechnicalIndicators = typeof technicalIndicators.$inferSelect;
export type InsertTechnicalIndicators = typeof technicalIndicators.$inferInsert;

// Trade Signals - AI-generated trade opportunities
export const tradeSignals = mysqlTable("trade_signals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  bias: mysqlEnum("bias", ["bullish", "bearish", "neutral"]).notNull(),
  entryPrice: decimal("entryPrice", { precision: 18, scale: 8 }).notNull(),
  stopLoss: decimal("stopLoss", { precision: 18, scale: 8 }).notNull(),
  takeProfitTarget1: decimal("takeProfitTarget1", { precision: 18, scale: 8 }).notNull(),
  takeProfitTarget2: decimal("takeProfitTarget2", { precision: 18, scale: 8 }),
  riskAmount: decimal("riskAmount", { precision: 18, scale: 8 }).notNull(),
  rewardAmount: decimal("rewardAmount", { precision: 18, scale: 8 }).notNull(),
  riskRewardRatio: decimal("riskRewardRatio", { precision: 5, scale: 2 }).notNull(),
  confidence: mysqlEnum("confidence", ["low", "medium", "high"]).notNull(),
  reasoning: text("reasoning"),
  marketStructure: text("marketStructure"), // JSON string with analysis
  smartMoneyAnalysis: text("smartMoneyAnalysis"), // JSON string with SMC analysis
  technicalAnalysis: text("technicalAnalysis"), // JSON string with indicators
  status: mysqlEnum("status", ["pending", "active", "closed", "rejected"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
}, (table) => ({
  userIdIdx: index("signals_userId_idx").on(table.userId),
  symbolIdx: index("signals_symbol_idx").on(table.symbol),
  statusIdx: index("signals_status_idx").on(table.status),
}));

export type TradeSignal = typeof tradeSignals.$inferSelect;
export type InsertTradeSignal = typeof tradeSignals.$inferInsert;

// Executed Trades - User's actual trades
export const executedTrades = mysqlTable("executed_trades", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  signalId: int("signalId"),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  direction: mysqlEnum("direction", ["long", "short"]).notNull(),
  entryPrice: decimal("entryPrice", { precision: 18, scale: 8 }).notNull(),
  entryTime: timestamp("entryTime").notNull(),
  exitPrice: decimal("exitPrice", { precision: 18, scale: 8 }),
  exitTime: timestamp("exitTime"),
  quantity: decimal("quantity", { precision: 20, scale: 8 }).notNull(),
  riskAmount: decimal("riskAmount", { precision: 18, scale: 8 }).notNull(),
  profitLoss: decimal("profitLoss", { precision: 18, scale: 8 }),
  profitLossPercent: decimal("profitLossPercent", { precision: 6, scale: 2 }),
  status: mysqlEnum("status", ["open", "closed", "cancelled"]).default("open").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("trades_userId_idx").on(table.userId),
  symbolIdx: index("trades_symbol_idx").on(table.symbol),
  statusIdx: index("trades_status_idx").on(table.status),
}));

export type ExecutedTrade = typeof executedTrades.$inferSelect;
export type InsertExecutedTrade = typeof executedTrades.$inferInsert;

// Risk Management Settings - Per-user risk parameters
export const riskSettings = mysqlTable("risk_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  riskPercentPerTrade: decimal("riskPercentPerTrade", { precision: 3, scale: 2 }).default("1.00").notNull(), // 1-2%
  minRiskRewardRatio: decimal("minRiskRewardRatio", { precision: 3, scale: 2 }).default("2.00").notNull(), // 1:2
  maxTradesPerDay: int("maxTradesPerDay").default(3).notNull(),
  accountBalance: decimal("accountBalance", { precision: 18, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RiskSettings = typeof riskSettings.$inferSelect;
export type InsertRiskSettings = typeof riskSettings.$inferInsert;

// TradingView Webhooks - Received webhook events
export const webhookEvents = mysqlTable("webhook_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  message: text("message").notNull(),
  payload: text("payload"), // JSON string
  status: mysqlEnum("status", ["received", "processed", "error"]).default("received").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("webhooks_userId_idx").on(table.userId),
  statusIdx: index("webhooks_status_idx").on(table.status),
}));

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = typeof webhookEvents.$inferInsert;

// Trade Journal - User notes and reflections
export const tradeJournal = mysqlTable("trade_journal", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tradeId: int("tradeId"),
  title: varchar("title", { length: 255 }).notNull(),
  entry: text("entry").notNull(),
  emotion: mysqlEnum("emotion", ["fear", "greed", "neutral", "confident"]),
  lessonsLearned: text("lessonsLearned"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  userIdIdx: index("journal_userId_idx").on(table.userId),
}));

export type TradeJournal = typeof tradeJournal.$inferSelect;
export type InsertTradeJournal = typeof tradeJournal.$inferInsert;