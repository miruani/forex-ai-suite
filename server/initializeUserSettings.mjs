/**
 * Initialize user risk settings
 * This script sets up the default risk management parameters for trading
 */

import { drizzle } from "drizzle-orm/mysql2";
import { riskSettings } from "../drizzle/schema.js";

const db = drizzle(process.env.DATABASE_URL);

async function initializeSettings() {
  try {
    console.log("🚀 Initializing risk settings for trading...\n");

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
      .where((t) => t.userId === defaultUserId)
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
        .where((t) => t.userId === defaultUserId);
    } else {
      console.log("✅ Creating new risk settings...\n");
      await db.insert(riskSettings).values(userSettings);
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
