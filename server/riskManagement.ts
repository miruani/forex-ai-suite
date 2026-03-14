/**
 * Risk Management Service
 * Enforces strict risk controls and position sizing rules
 */

import { getRiskSettings, getTradeHistory } from "./db";
import type { ExecutedTrade, RiskSettings } from "../drizzle/schema";

export interface RiskValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PositionSizing {
  riskAmount: number;
  positionSize: number;
  recommendedStopLoss: number;
  recommendedTakeProfit: number;
}

/**
 * Validate trade against risk management rules
 */
export async function validateTradeRisk(
  userId: number,
  entryPrice: number,
  stopLoss: number,
  takeProfit: number,
  quantity: number
): Promise<RiskValidation> {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Get user's risk settings
  const riskSettings = await getRiskSettings(userId);
  if (!riskSettings) {
    errors.push("Risk settings not configured for user");
    return { isValid: false, errors, warnings };
  }

  // Calculate risk amount
  const riskAmount = Math.abs(entryPrice - stopLoss) * quantity;
  const maxRiskAmount = (parseFloat(riskSettings.accountBalance.toString()) * parseFloat(riskSettings.riskPercentPerTrade.toString())) / 100;

  // Validate 1-2% risk rule
  if (riskAmount > maxRiskAmount) {
    errors.push(
      `Risk amount (${riskAmount.toFixed(2)}) exceeds maximum allowed (${maxRiskAmount.toFixed(2)}) for 1-2% rule`
    );
  }

  // Calculate risk/reward ratio
  const rewardAmount = Math.abs(takeProfit - entryPrice) * quantity;
  const riskRewardRatio = rewardAmount > 0 ? rewardAmount / riskAmount : 0;
  const minRatio = parseFloat(riskSettings.minRiskRewardRatio.toString());

  // Validate 1:2 minimum risk/reward ratio
  if (riskRewardRatio < minRatio) {
    errors.push(
      `Risk/Reward ratio (${riskRewardRatio.toFixed(2)}) is below minimum required (${minRatio.toFixed(2)})`
    );
  }

  // Check daily trade limit
  const trades = await getTradeHistory(userId, 100);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tradesOpenedToday = trades.filter((trade) => {
    const tradeDate = new Date(trade.createdAt);
    tradeDate.setHours(0, 0, 0, 0);
    return tradeDate.getTime() === today.getTime() && trade.status === "open";
  });

  if (tradesOpenedToday.length >= riskSettings.maxTradesPerDay) {
    errors.push(
      `Daily trade limit (${riskSettings.maxTradesPerDay}) has been reached. Trades opened today: ${tradesOpenedToday.length}`
    );
  }

  // Validate entry and stop loss
  if (entryPrice === stopLoss) {
    errors.push("Entry price cannot equal stop loss");
  }

  if (entryPrice === takeProfit) {
    errors.push("Entry price cannot equal take profit");
  }

  // Validate stop loss is on correct side
  if (entryPrice > stopLoss && entryPrice < takeProfit) {
    // Long trade - stop loss should be below entry
  } else if (entryPrice < stopLoss && entryPrice > takeProfit) {
    // Short trade - stop loss should be above entry
  } else {
    errors.push("Invalid stop loss or take profit placement");
  }

  // Warnings
  if (riskAmount < maxRiskAmount * 0.1) {
    warnings.push("Risk amount is very small compared to account size");
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Calculate position size based on risk parameters
 */
export async function calculatePositionSize(
  userId: number,
  entryPrice: number,
  stopLoss: number,
  targetRiskPercent: number = 1
): Promise<PositionSizing | null> {
  const riskSettings = await getRiskSettings(userId);
  if (!riskSettings) {
    console.error("[Risk Management] Risk settings not found for user", userId);
    return null;
  }

  const accountBalance = parseFloat(riskSettings.accountBalance.toString());
  const riskAmount = (accountBalance * targetRiskPercent) / 100;
  const stopLossDistance = Math.abs(entryPrice - stopLoss);

  if (stopLossDistance === 0) {
    console.error("[Risk Management] Stop loss distance cannot be zero");
    return null;
  }

  const positionSize = riskAmount / stopLossDistance;

  // Calculate recommended take profit for 1:2 ratio
  const minRatio = parseFloat(riskSettings.minRiskRewardRatio.toString());
  const rewardDistance = stopLossDistance * minRatio;
  const recommendedTakeProfit =
    entryPrice > stopLoss ? entryPrice + rewardDistance : entryPrice - rewardDistance;

  return {
    riskAmount,
    positionSize,
    recommendedStopLoss: stopLoss,
    recommendedTakeProfit,
  };
}

/**
 * Check if user has reached daily trade limit
 */
export async function checkDailyTradeLimit(userId: number): Promise<{
  reached: boolean;
  tradesOpenedToday: number;
  limit: number;
}> {
  const riskSettings = await getRiskSettings(userId);
  if (!riskSettings) {
    return { reached: true, tradesOpenedToday: 0, limit: 0 };
  }

  const trades = await getTradeHistory(userId, 100);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tradesOpenedToday = trades.filter((trade) => {
    const tradeDate = new Date(trade.createdAt);
    tradeDate.setHours(0, 0, 0, 0);
    return tradeDate.getTime() === today.getTime() && trade.status === "open";
  });

  return {
    reached: tradesOpenedToday.length >= riskSettings.maxTradesPerDay,
    tradesOpenedToday: tradesOpenedToday.length,
    limit: riskSettings.maxTradesPerDay,
  };
}

/**
 * Calculate profit/loss for a closed trade
 */
export function calculateTradeMetrics(
  entryPrice: number,
  exitPrice: number,
  quantity: number,
  direction: "long" | "short"
): {
  profitLoss: number;
  profitLossPercent: number;
  isWin: boolean;
} {
  let profitLoss = 0;

  if (direction === "long") {
    profitLoss = (exitPrice - entryPrice) * quantity;
  } else {
    profitLoss = (entryPrice - exitPrice) * quantity;
  }

  const profitLossPercent = (profitLoss / (entryPrice * quantity)) * 100;

  return {
    profitLoss,
    profitLossPercent,
    isWin: profitLoss > 0,
  };
}

/**
 * Get performance statistics for user
 */
export async function getPerformanceStats(userId: number): Promise<{
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
}> {
  const trades = await getTradeHistory(userId, 1000);
  const closedTrades = trades.filter((t) => t.status === "closed" && t.profitLoss !== null);

  if (closedTrades.length === 0) {
    return {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      totalProfit: 0,
      totalLoss: 0,
      netProfit: 0,
      profitFactor: 0,
      averageWin: 0,
      averageLoss: 0,
    };
  }

  let totalProfit = 0;
  let totalLoss = 0;
  let winningTrades = 0;
  let losingTrades = 0;

  for (const trade of closedTrades) {
    const pl = parseFloat(trade.profitLoss?.toString() || "0");
    if (pl > 0) {
      totalProfit += pl;
      winningTrades++;
    } else if (pl < 0) {
      totalLoss += Math.abs(pl);
      losingTrades++;
    }
  }

  const netProfit = totalProfit - totalLoss;
  const winRate = (winningTrades / closedTrades.length) * 100;
  const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0;
  const averageWin = winningTrades > 0 ? totalProfit / winningTrades : 0;
  const averageLoss = losingTrades > 0 ? totalLoss / losingTrades : 0;

  return {
    totalTrades: closedTrades.length,
    winningTrades,
    losingTrades,
    winRate,
    totalProfit,
    totalLoss,
    netProfit,
    profitFactor,
    averageWin,
    averageLoss,
  };
}
