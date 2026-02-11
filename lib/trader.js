/**
 * Position Sizing & Trade Executor
 * Uses Kelly criterion for optimal position sizing
 */

class KellyTrader {
  constructor(config = {}) {
    this.minMispricing = config.minMispricing || 8; // 8% threshold
    this.maxBankrollPct = config.maxBankrollPct || 6; // Max 6% per trade
    this.kellyFraction = config.kellyFraction || 0.25; // Kelly with safety margin
    this.minTrade = config.minTrade || 1;
    this.maxTrade = config.maxTrade || 100;
  }

  calculateKelly(b, p) {
    // b = odds (profit per $1), p = probability of win
    // For binary: b = (1-p)/p, so Kelly = 2p - 1 (simplified)
    const kelly = 2 * p - 1;
    return Math.max(0, kelly * this.kellyFraction);
  }

  calculatePositionSize(market, analysis, bankroll) {
    const marketPrice = market.yesPrice;
    const fairValue = analysis.fairValue;

    // Calculate mispricing
    const mispricing = Math.abs(fairValue - marketPrice);
    const direction = fairValue > marketPrice ? 'YES' : 'NO';

    // Check if mispricing exceeds threshold
    if (mispricing < this.minMispricing / 100) {
      return null; // Not enough edge
    }

    // Calculate Kelly size
    const winProbability = fairValue;
    const lossProbability = 1 - fairValue;
    const odds = lossProbability / winProbability;
    const kellyPct = this.calculateKelly(odds, winProbability);

    // Convert to dollar amount
    let positionSize = bankroll * kellyPct;

    // Apply constraints
    positionSize = Math.max(positionSize, this.minTrade);
    positionSize = Math.min(positionSize, bankroll * this.maxBankrollPct / 100);
    positionSize = Math.min(positionSize, this.maxTrade);

    // Round to nearest cent
    positionSize = Math.round(positionSize * 100) / 100;

    return {
      direction,
      marketPrice,
      fairValue,
      mispricing: mispricing * 100,
      kellyPct: kellyPct * 100,
      positionSize,
      expectedValue: positionSize * (fairValue - marketPrice) / marketPrice,
      confidence: analysis.confidence
    };
  }

  findOpportunities(markets, analyses, bankroll) {
    const opportunities = [];

    for (let i = 0; i < markets.length; i++) {
      const market = markets[i];
      const analysis = analyses.find(a => a.marketId === market.id);

      if (!analysis) continue;

      const trade = this.calculatePositionSize(market, analysis, bankroll);

      if (trade) {
        opportunities.push({
          ...market,
          trade
        });
      }
    }

    // Sort by expected value
    opportunities.sort((a, b) => b.trade.expectedValue - a.trade.expectedValue);

    return opportunities;
  }
}

module.exports = KellyTrader;
