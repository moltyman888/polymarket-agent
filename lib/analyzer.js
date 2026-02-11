/**
 * Minimax-Powered Fair Value Analyzer
 * Uses AI to estimate true probability of market outcomes
 */

const fetch = require('node-fetch');

class FairValueAnalyzer {
  constructor(config = {}) {
    this.apiKey = config.apiKey || process.env.MINIMAX_API_KEY;
    this.model = config.model || 'abab6.5s-chat';
    this.apiBase = 'https://api.minimax.chat/v1/text/chatcompletion_v2';
    this.maxTokens = config.maxTokens || 1024;
    this.cache = new Map();
  }

  async analyzeMarket(market) {
    const cacheKey = `${market.id}-${Date.now() - (Date.now() % 3600000)}`; // Cache for 1 hour

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const prompt = this.buildPrompt(market);

    try {
      const response = await fetch(this.apiBase, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: 'You are a prediction market analyst. Estimate the true probability of YES outcomes. Respond ONLY with JSON.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: this.maxTokens,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const error = await response.text();
        console.error(`Minimax API error: ${response.status} - ${error}`);
        return this.defaultEstimate(market);
      }

      const result = await response.json();

      if (!result.choices || !result.choices[0]) {
        console.error('No choices in Minimax response');
        return this.defaultEstimate(market);
      }

      const completion = result.choices[0].message.content;
      const fairValue = this.parseResponse(completion);

      const analysis = {
        marketId: market.id,
        fairValue: fairValue,
        confidence: this.calculateConfidence(result),
        reasoning: completion.substring(0, 500),
        timestamp: Date.now()
      };

      this.cache.set(cacheKey, analysis);
      return analysis;

    } catch (error) {
      console.error(`Analysis failed for ${market.id}: ${error.message}`);
      return this.defaultEstimate(market);
    }
  }

  buildPrompt(market) {
    return `
Analyze this prediction market and estimate the TRUE probability that the answer is YES.

Market Question: ${market.question}
${market.description ? `Description: ${market.description}` : ''}
${market.category ? `Category: ${market.category}` : ''}
${market.endDate ? `Ends: ${new Date(market.endDate).toLocaleDateString()}` : ''}

Current Market Price: ${(market.yesPrice * 100).toFixed(1)}%

Your task:
1. Analyze the available information
2. Estimate the true probability (0-100%)
3. Explain your reasoning briefly

Respond ONLY with JSON in this format:
{"probability": XX.X, "reasoning": "brief explanation"}

Where probability is your best estimate of the true likelihood the answer is YES.
`;
  }

  parseResponse(completion) {
    try {
      // Try to extract JSON
      const jsonMatch = completion.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (typeof data.probability === 'number') {
          return Math.max(0, Math.min(1, data.probability / 100));
        }
      }
    } catch (e) {}

    // Fallback: extract number from text
    const numberMatch = completion.match(/(\d+(?:\.\d+)?)/);
    if (numberMatch) {
      const value = parseFloat(numberMatch[1]);
      if (value <= 1) return value;
      return value / 100;
    }

    return 0.5;
  }

  calculateConfidence(result) {
    // Simple confidence based on response quality
    const length = result.choices?.[0]?.message?.content?.length || 0;
    if (length > 200) return 0.8;
    if (length > 100) return 0.6;
    return 0.4;
  }

  defaultEstimate(market) {
    return {
      marketId: market.id,
      fairValue: market.yesPrice,
      confidence: 0.3,
      reasoning: 'Using market price as default',
      timestamp: Date.now()
    };
  }

  async analyzeBatch(markets, parallel = 5) {
    console.log(`🧠 Analyzing ${markets.length} markets with Minimax...`);

    const results = [];

    // Process in parallel batches
    for (let i = 0; i < markets.length; i += parallel) {
      const batch = markets.slice(i, i + parallel);
      const batchResults = await Promise.all(batch.map(m => this.analyzeMarket(m)));
      results.push(...batchResults);

      // Rate limiting - be respectful to API
      if (i + parallel < markets.length) {
        await this.delay(500); // 500ms between batches
      }
    }

    console.log(`✅ Analyzed ${results.length} markets`);

    return results;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = FairValueAnalyzer;
