/**
 * Polymarket Market Scanner
 * Fetches markets and filters for trading opportunities
 */

const fetch = require('node-fetch');

const API_BASE = process.env.POLYMARKET_API_BASE || 'https://api.polymarket.com';

class MarketScanner {
  constructor(config = {}) {
    this.apiKey = config.apiKey || process.env.POLYMARKET_API_KEY;
    this.apiBase = config.apiBase || API_BASE;
  }

  async fetchMarkets(options = {}) {
    const params = new URLSearchParams({
      limit: options.limit || 1000,
      active: 'true',
      ...options.filters
    });

    const response = await fetch(`${this.apiBase}/markets?${params}`, {
      headers: this.getHeaders()
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch markets: ${response.status}`);
    }

    return response.json();
  }

  async fetchMarketDetails(marketId) {
    const response = await fetch(`${this.apiBase}/markets/${marketId}`, {
      headers: this.getHeaders()
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch market ${marketId}: ${response.status}`);
    }

    return response.json();
  }

  async fetchOrderBook(marketId) {
    const response = await fetch(`${this.apiBase}/markets/${marketId}/order-book`, {
      headers: this.getHeaders()
    });

    if (!response.ok) {
      return null; // No order book available
    }

    return response.json();
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    return headers;
  }

  async scan(options = {}) {
    console.log('🔍 Scanning Polymarket for opportunities...');

    const markets = await this.fetchMarkets({
      limit: options.limit || 500,
      filters: {
        outcome: 'Yes,No', // Binary markets only
        active: 'true'
      }
    });

    console.log(`📊 Found ${markets.length} active binary markets`);

    // Filter and enrich markets
    const opportunities = [];

    for (const market of markets) {
      if (!market.outcomes || market.outcomes.length !== 2) {
        continue; // Skip non-binary markets
      }

      const yesOutcome = market.outcomes.find(o => o.toLowerCase() === 'yes');
      const noOutcome = market.outcomes.find(o => o.toLowerCase() === 'no');

      const yesPrice = market.prices?.[yesOutcome?.index] || market.probability || 0.5;
      const noPrice = market.prices?.[noOutcome?.index] || (1 - yesPrice);

      const opportunity = {
        id: market.id,
        question: market.question || market.title,
        description: market.description,
        category: market.category,
        outcomes: market.outcomes,
        yesPrice: parseFloat(yesPrice),
        noPrice: parseFloat(noPrice),
        volume: market.volume || 0,
        liquidity: market.liquidity || 0,
        endDate: market.endDate || market.expirationDate,
        url: `https://polymarket.com/market/${market.slug || market.id}`
      };

      opportunities.push(opportunity);
    }

    console.log(`✅ ${opportunities.length} binary markets ready for analysis`);

    return opportunities;
  }
}

module.exports = MarketScanner;
