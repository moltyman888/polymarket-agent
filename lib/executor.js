/**
 * Polymarket Trade Executor
 * Places bets on identified opportunities
 */

const fetch = require('node-fetch');

class TradeExecutor {
  constructor(config = {}) {
    this.apiKey = config.apiKey || process.env.POLYMARKET_API_KEY;
    this.apiBase = config.apiBase || 'https://api.polymarket.com';
    this.balance = 0;
  }

  async getBalance() {
    if (this.balance > 0) return this.balance;

    try {
      const response = await fetch(`${this.apiBase}/me/balance`, {
        headers: this.getHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        this.balance = data.balance || 0;
      }
    } catch (e) {
      console.error('Failed to fetch balance:', e.message);
    }

    return this.balance;
  }

  async placeBet(marketId, direction, amount) {
    // Check balance
    const balance = await this.getBalance();
    if (balance < amount) {
      throw new Error(`Insufficient balance: ${balance} < ${amount}`);
    }

    console.log(`💰 Placing bet: ${direction} $${amount} on ${marketId}`);

    try {
      const response = await fetch(`${this.apiBase}/markets/${marketId}/bet`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          outcome: direction.toLowerCase(),
          amount: amount,
          slippage: 0.02 // 2% slippage tolerance
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || `Trade failed: ${response.status}`);
      }

      const result = await response.json();

      console.log(`✅ Bet placed: ${result.orderId}`);

      return {
        orderId: result.orderId,
        marketId,
        direction,
        amount,
        price: result.price,
        timestamp: Date.now()
      };

    } catch (error) {
      console.error(`❌ Trade failed: ${error.message}`);
      throw error;
    }
  }

  async executeStrategy(opportunities, maxTrades = 5) {
    const results = [];
    const executed = [];

    // Take best opportunities
    const toExecute = opportunities.slice(0, maxTrades);

    for (const opportunity of toExecute) {
      try {
        const result = await this.placeBet(
          opportunity.id,
          opportunity.trade.direction,
          opportunity.trade.positionSize
        );

        executed.push({
          ...result,
          fairValue: opportunity.trade.fairValue,
          mispricing: opportunity.trade.mispricing
        });

        results.push({
          market: opportunity.question.substring(0, 50) + '...',
          direction: opportunity.trade.direction,
          amount: opportunity.trade.positionSize,
          fairValue: (opportunity.trade.fairValue * 100).toFixed(1) + '%',
          mispricing: opportunity.trade.mispricing.toFixed(1) + '%'
        });

      } catch (error) {
        console.error(`Failed to execute: ${error.message}`);
      }
    }

    return {
      executed: executed.length,
      trades: results,
      totalValue: executed.reduce((sum, t) => sum + t.amount, 0)
    };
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
}

module.exports = TradeExecutor;
