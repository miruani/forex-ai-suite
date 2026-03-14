# Forex AI Trader - Research Findings

## TradingView Integration

### Webhook Configuration
- **URL**: TradingView sends POST requests to your webhook endpoint
- **Content-Type**: Automatically set to `application/json` if message is valid JSON, otherwise `text/plain`
- **IP Allowlist**: TradingView uses these IPs:
  - 52.89.214.238
  - 34.212.75.30
  - 54.218.53.128
  - 52.32.178.7
- **Port Restrictions**: Only ports 80 and 443 accepted
- **Timeout**: 3-second timeout for webhook processing
- **IPv6**: Not supported
- **Security**: Requires 2-factor authentication enabled on TradingView account
- **Message Format**: Can send custom JSON with alert data

### Webhook Implementation Strategy
1. Create a protected endpoint `/api/webhooks/tradingview` on the backend
2. TradingView will POST alert data when conditions are triggered
3. Parse incoming webhook data and store in database
4. Trigger AI analysis on received signals
5. Update frontend in real-time via WebSocket or polling

## Market Data APIs

### Finnhub API (Recommended)
- **Free Tier**: Yes, with API key
- **Data Coverage**:
  - Forex: Real-time quotes from 10+ forex brokers
  - Crypto: 15+ crypto exchanges
  - Technical indicators: Pre-computed support/resistance, patterns
  - Historical data: 30+ years available
- **Endpoints**:
  - Real-time quotes (REST)
  - WebSocket for streaming data
  - Technical analysis indicators
  - News and sentiment data
- **Rate Limits**: Free tier has reasonable limits for development

### Alpha Vantage API
- **Free Tier**: Yes, with API key
- **Data Coverage**:
  - Forex rates
  - Crypto data
  - Commodities (Gold, Oil)
  - Technical indicators (60+)
  - Historical data
- **Endpoints**:
  - FX_DAILY, FX_INTRADAY for Forex
  - GLOBAL_QUOTE for real-time
  - Technical indicators (SMA, RSI, MACD, ATR, etc.)

## Architecture Decision

### Recommended Approach
1. **Primary Data Source**: Finnhub API for real-time Forex and Crypto
2. **Secondary Source**: Alpha Vantage for commodities and technical indicators
3. **TradingView Integration**: Webhooks for user-defined alerts and signals
4. **Data Storage**: Cache market data in database for historical analysis
5. **Real-time Updates**: WebSocket connections for live price streaming

### Supported Assets
- **Forex Pairs** (7): EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD, NZD/USD
- **Commodities** (2): Gold (XAU/USD), US Oil (CL)
- **Cryptocurrencies** (4): BTC, ETH, SOL, BNB

## Technical Stack
- **Backend**: Express.js + tRPC for API procedures
- **Database**: MySQL for storing market data, trades, analysis results
- **Real-time**: WebSocket for live price updates
- **AI Integration**: OpenAI API for trade analysis and signal generation
- **Frontend**: React with TradingView chart widgets

## Next Steps
1. Set up database schema for market data, trades, and analysis
2. Implement market data fetching from Finnhub and Alpha Vantage
3. Create TradingView webhook endpoint
4. Build AI analysis engine using OpenAI
5. Develop frontend dashboard with real-time updates
