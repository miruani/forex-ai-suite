import { describe, it, expect } from "vitest";

/**
 * Test to validate that API keys are correctly configured
 * This test verifies that the environment variables are set and accessible
 */
describe("API Keys Configuration", () => {
  it("should have OPENAI_API_KEY configured", () => {
    const key = process.env.OPENAI_API_KEY;
    expect(key).toBeDefined();
    expect(key).toMatch(/^sk-proj-/); // OpenAI keys start with sk-proj-
    expect(key?.length).toBeGreaterThan(50); // OpenAI keys are long
  });

  it("should have FINNHUB_API_KEY configured", () => {
    const key = process.env.FINNHUB_API_KEY;
    expect(key).toBeDefined();
    expect(key?.length).toBeGreaterThan(10);
  });

  it("should have ALPHA_VANTAGE_API_KEY configured", () => {
    const key = process.env.ALPHA_VANTAGE_API_KEY;
    expect(key).toBeDefined();
    expect(key?.length).toBeGreaterThan(10);
  });

  it("should validate OpenAI key format", () => {
    const key = process.env.OPENAI_API_KEY;
    // OpenAI keys have specific format: sk-proj-xxxxx
    expect(key).toMatch(/^sk-proj-[A-Za-z0-9_-]{80,}$/);
  });

  it("should have all required keys present", () => {
    const requiredKeys = ["OPENAI_API_KEY", "FINNHUB_API_KEY", "ALPHA_VANTAGE_API_KEY"];
    const missingKeys = requiredKeys.filter((key) => !process.env[key]);

    expect(missingKeys).toHaveLength(0);
  });
});
