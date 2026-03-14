import { describe, it, expect } from "vitest";
import { verifyBotToken } from "./telegramBot";

/**
 * Test to validate that Telegram bot token is correctly configured
 */
describe("Telegram Bot Configuration", () => {
  it("should have TELEGRAM_BOT_TOKEN configured", () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    expect(token).toBeDefined();
    expect(token?.length).toBeGreaterThan(10);
  });

  it("should have TELEGRAM_CHAT_ID configured", () => {
    const chatId = process.env.TELEGRAM_CHAT_ID;
    expect(chatId).toBeDefined();
    expect(chatId?.length).toBeGreaterThan(5);
  });

  it("should have valid Telegram bot token format", () => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    // Telegram bot tokens have format: digits:alphanumeric
    expect(token).toMatch(/^\d+:[A-Za-z0-9_-]+$/);
  });

  it("should have valid Telegram chat ID format", () => {
    const chatId = process.env.TELEGRAM_CHAT_ID;
    // Chat IDs are numeric
    expect(chatId).toMatch(/^\d+$/);
  });

  it("should verify bot token is valid", async () => {
    const isValid = await verifyBotToken();
    expect(isValid).toBe(true);
  });

  it("should have all Telegram credentials present", () => {
    const requiredKeys = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"];
    const missingKeys = requiredKeys.filter((key) => !process.env[key]);

    expect(missingKeys).toHaveLength(0);
  });
});
