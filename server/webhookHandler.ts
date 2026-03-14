/**
 * TradingView Webhook Handler
 * Processes incoming webhook alerts from TradingView
 */

import { logWebhookEvent } from "./db";
import type { InsertWebhookEvent } from "../drizzle/schema";

export interface WebhookPayload {
  symbol: string;
  message: string;
  timestamp?: number;
  [key: string]: unknown;
}

/**
 * Validate webhook signature (optional, for security)
 * TradingView doesn't provide built-in signatures, but you can add custom validation
 */
export function validateWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  // Implement signature validation if needed
  // For now, we'll just validate that the payload is not empty
  return !!(payload && payload.length > 0);
}

/**
 * Parse webhook payload from TradingView
 */
export function parseWebhookPayload(body: string | Record<string, unknown>): WebhookPayload | null {
  try {
    let payload: Record<string, unknown>;

    if (typeof body === "string") {
      // Try to parse as JSON
      try {
        payload = JSON.parse(body);
      } catch {
        // If not JSON, treat as plain text message
        return {
          symbol: "UNKNOWN",
          message: body,
          timestamp: Date.now(),
        };
      }
    } else {
      payload = body;
    }

    // Extract symbol and message
    const symbol = (payload.symbol as string) || (payload.pair as string) || "UNKNOWN";
    const message = (payload.message as string) || (payload.text as string) || JSON.stringify(payload);

    return {
      symbol: symbol.toUpperCase(),
      message,
      timestamp: Date.now(),
      ...payload,
    };
  } catch (error) {
    console.error("[Webhook] Failed to parse payload:", error);
    return null;
  }
}

/**
 * Process webhook event and store in database
 */
export async function processWebhookEvent(
  userId: number,
  payload: WebhookPayload
): Promise<boolean> {
  try {
    const event: InsertWebhookEvent = {
      userId,
      symbol: payload.symbol,
      message: payload.message,
      payload: JSON.stringify(payload),
      status: "received",
    };

    const result = await logWebhookEvent(event);
    return result !== null;
  } catch (error) {
    console.error("[Webhook] Failed to process event:", error);
    return false;
  }
}

/**
 * Extract trade signal from webhook message
 * Parses common TradingView alert formats
 */
export function extractTradeSignal(message: string): {
  bias?: "bullish" | "bearish" | "neutral";
  action?: "buy" | "sell" | "close";
  confidence?: "low" | "medium" | "high";
} | null {
  const lowerMessage = message.toLowerCase();

  let bias: "bullish" | "bearish" | "neutral" | undefined;
  let action: "buy" | "sell" | "close" | undefined;
  let confidence: "low" | "medium" | "high" | undefined;

  // Detect bias
  if (
    lowerMessage.includes("bullish") ||
    lowerMessage.includes("buy") ||
    lowerMessage.includes("long")
  ) {
    bias = "bullish";
    action = "buy";
  } else if (
    lowerMessage.includes("bearish") ||
    lowerMessage.includes("sell") ||
    lowerMessage.includes("short")
  ) {
    bias = "bearish";
    action = "sell";
  } else if (lowerMessage.includes("close") || lowerMessage.includes("exit")) {
    action = "close";
  }

  // Detect confidence
  if (lowerMessage.includes("high") || lowerMessage.includes("strong")) {
    confidence = "high";
  } else if (lowerMessage.includes("medium") || lowerMessage.includes("moderate")) {
    confidence = "medium";
  } else if (lowerMessage.includes("low") || lowerMessage.includes("weak")) {
    confidence = "low";
  }

  if (!bias && !action) {
    return null;
  }

  return { bias, action, confidence };
}

/**
 * Format webhook response for TradingView
 */
export function formatWebhookResponse(success: boolean, message: string = ""): Record<string, unknown> {
  return {
    status: success ? "success" : "error",
    message: message || (success ? "Webhook processed successfully" : "Failed to process webhook"),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Validate webhook payload structure
 */
export function validateWebhookPayload(payload: WebhookPayload): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!payload.symbol || typeof payload.symbol !== "string") {
    errors.push("Missing or invalid symbol");
  }

  if (!payload.message || typeof payload.message !== "string") {
    errors.push("Missing or invalid message");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
