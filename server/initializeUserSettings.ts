/**
 * Initialize user risk settings
 * This script sets up the default risk management parameters for trading
 */

import { getDb } from "./db";
import { riskSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";

async function initializeSettings() {
  try {
    console.log("🚀 Initializing risk settings for trading...\n");

    const db = await getDb();
    if (!db) {
      throw new Error("Database connection failed");
    }

    // Default user ID (will be replaced with actual user ID after login)
    const defaultUserId = 1;

    // User's trading parameters
    const userSettings = {
      userId: defaultUserId,
      accountBalance: "1000",
      riskPercentPerTrade: "1",
      minRiskRewardRatio: "2",
      maxTradesPerDay: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Check if settings already exist
    const existing = await db
      .select()
      .from(riskSettings)
      .where(eq(riskSettings.userId, defaultUserId))
      .limit(1);

    if (existing.length > 0) {
      console.log("✅ Risk settings already exist. Updating...\n");
      await db
        .update(riskSettings)
        .set({
          accountBalance: userSettings.accountBalance,
          riskPercentPerTrade: userSettings.riskPercentPerTrade,
          minRiskRewardRatio: userSettings.minRiskRewardRatio,
          maxTradesPerDay: userSettings.maxTradesPerDay,
          updatedAt: new Date(),
        })
        .where(eq(riskSettings.userId, defaultUserId));
    } else {
      console.log("✅ Creating new risk settings...\n");
      await db.insert(riskSettings).values(userSettings as any);
    }

    console.log("📊 Your Trading Rules:");
    console.log(`   💰 Account Balance: $${userSettings.accountBalance}`);
    console.log(`   ⚠️  Risk Per Trade: ${userSettings.riskPercentPerTrade}%`);
    console.log(`   📈 Min Risk:Reward: 1:${userSettings.minRiskRewardRatio}`);
    console.log(`   📅 Max Trades/Day: ${userSettings.maxTradesPerDay}`);
    console.log("\n✨ Your robot is now configured and ready to trade!\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error initializing settings:", error);
    process.exit(1);
  }
}

initializeSettings();
