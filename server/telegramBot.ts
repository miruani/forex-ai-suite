/**
 * Telegram Bot Service
 * Sends trade signals and notifications to user's Telegram account
 */

import axios from "axios";

// Telegram Bot Configuration
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

interface TradeSignalMessage {
  symbol: string;
  bias: "bullish" | "bearish" | "neutral";
  entryPrice: number;
  stopLoss: number;
  takeProfitTarget1: number;
  riskRewardRatio: number;
  confidence: "low" | "medium" | "high";
  reasoning: string;
}

/**
 * Get chat ID from Telegram username
 * This requires the user to have interacted with the bot first
 */
export async function getChatIdFromUsername(username: string): Promise<string | null> {
  try {
    // In production, you would need to implement a proper way to get chat IDs
    // For now, we'll store this in environment or database
    // The user needs to start the bot first
    console.log(`[Telegram] Looking up chat ID for ${username}`);
    
    // This would be stored in your database or environment
    // For now, returning null - user will need to set this up
    return null;
  } catch (error) {
    console.error("[Telegram] Error getting chat ID:", error);
    return null;
  }
}

/**
 * Send a trade signal to Telegram
 */
export async function sendTradeSignal(chatId: string, signal: TradeSignalMessage): Promise<boolean> {
  try {
    const message = formatTradeSignalMessage(signal);

    const response = await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
      chat_id: chatId,
      text: message,
      parse_mode: "HTML",
    });

    console.log(`[Telegram] Signal sent to ${chatId}`);
    return response.status === 200;
  } catch (error) {
    console.error("[Telegram] Error sending message:", error);
    return false;
  }
}

/**
 * Format trade signal for Telegram message
 */
function formatTradeSignalMessage(signal: TradeSignalMessage): string {
  const emoji = signal.bias === "bullish" ? "📈" : signal.bias === "bearish" ? "📉" : "➡️";
  const confidenceEmoji = signal.confidence === "high" ? "🔥" : signal.confidence === "medium" ? "⚡" : "⚠️";

  return `
${emoji} <b>NEW TRADE SIGNAL</b> ${emoji}

<b>Asset:</b> ${signal.symbol}
<b>Direction:</b> ${signal.bias.toUpperCase()}
<b>Confidence:</b> ${confidenceEmoji} ${signal.confidence.toUpperCase()}

<b>📊 Trade Setup:</b>
├─ Entry: <code>${signal.entryPrice.toFixed(4)}</code>
├─ Stop Loss: <code>${signal.stopLoss.toFixed(4)}</code>
├─ Take Profit: <code>${signal.takeProfitTarget1.toFixed(4)}</code>
└─ Risk:Reward: <code>1:${signal.riskRewardRatio.toFixed(1)}</code>

<b>💡 Analysis:</b>
${signal.reasoning}

<i>Check your dashboard for more details!</i>
  `.trim();
}

/**
 * Send a test message to verify bot is working
 */
export async function sendTestMessage(chatId: string): Promise<boolean> {
  try {
    const response = await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
      chat_id: chatId,
      text: "✅ <b>Telegram Bot Connected!</b>\n\nYour Elite AI Trading Agent is now sending signals to Telegram.",
      parse_mode: "HTML",
    });

    console.log(`[Telegram] Test message sent to ${chatId}`);
    return response.status === 200;
  } catch (error) {
    console.error("[Telegram] Error sending test message:", error);
    return false;
  }
}

/**
 * Send market update to Telegram
 */
export async function sendMarketUpdate(chatId: string, assets: Array<{ symbol: string; price: number; change: number }>): Promise<boolean> {
  try {
    let message = "📊 <b>Market Update</b>\n\n";

    for (const asset of assets) {
      const changeEmoji = asset.change >= 0 ? "📈" : "📉";
      message += `${changeEmoji} <b>${asset.symbol}</b>: <code>${asset.price.toFixed(4)}</code> (${asset.change >= 0 ? "+" : ""}${asset.change.toFixed(2)}%)\n`;
    }

    const response = await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
      chat_id: chatId,
      text: message,
      parse_mode: "HTML",
    });

    console.log(`[Telegram] Market update sent to ${chatId}`);
    return response.status === 200;
  } catch (error) {
    console.error("[Telegram] Error sending market update:", error);
    return false;
  }
}

/**
 * Send alert notification to Telegram
 */
export async function sendAlert(chatId: string, title: string, message: string): Promise<boolean> {
  try {
    const fullMessage = `🚨 <b>${title}</b>\n\n${message}`;

    const response = await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
      chat_id: chatId,
      text: fullMessage,
      parse_mode: "HTML",
    });

    console.log(`[Telegram] Alert sent to ${chatId}`);
    return response.status === 200;
  } catch (error) {
    console.error("[Telegram] Error sending alert:", error);
    return false;
  }
}

/**
 * Get bot info to verify token is valid
 */
export async function verifyBotToken(): Promise<boolean> {
  try {
    const response = await axios.get(`${TELEGRAM_API_URL}/getMe`);
    console.log(`[Telegram] Bot verified: ${response.data.result.username}`);
    return response.status === 200;
  } catch (error) {
    console.error("[Telegram] Invalid bot token:", error);
    return false;
  }
}
