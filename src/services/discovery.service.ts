import { GMGNService, GMGNTrendingToken } from './gmgn.service';
import { Token } from '../models/token.model';
import { config } from '../config';
import { Logger } from '../utils/logger';

export class DiscoveryService {
  constructor(private gmgnService: GMGNService) {}

  async discoverTokens(): Promise<Token[]> {
    Logger.info('Discovering new tokens...');

    // Fetch trending tokens from multiple timeframes
    const [trending1m, trending5m, trending1h] = await Promise.all([
      this.gmgnService.getTrendingTokens('1m', 30),
      this.gmgnService.getTrendingTokens('5m', 30),
      this.gmgnService.getTrendingTokens('1h', 30),
    ]);

    // Combine and deduplicate
    const allTokens = [...trending1m, ...trending5m, ...trending1h];
    const uniqueTokens = this.deduplicateTokens(allTokens);

    // Filter by criteria
    const filteredTokens = uniqueTokens.filter(t => this.meetsBasicCriteria(t));

    Logger.info(`Found ${filteredTokens.length} tokens meeting basic criteria`);

    return filteredTokens.map(t => this.mapToToken(t));
  }

  private deduplicateTokens(tokens: GMGNTrendingToken[]): GMGNTrendingToken[] {
    const seen = new Set<string>();
    return tokens.filter(token => {
      if (seen.has(token.address)) return false;
      seen.add(token.address);
      return true;
    });
  }

  private meetsBasicCriteria(token: GMGNTrendingToken): boolean {
    const now = Date.now();
    const tokenAge = (now - token.created_timestamp * 1000) / (1000 * 60 * 60); // hours

    // Filter criteria
    if (tokenAge > config.bot.maxTokenAgeHours) {
      return false; // Too old
    }

    if (token.liquidity < config.bot.minLiquidityUsd) {
      return false; // Insufficient liquidity
    }

    if (!token.symbol || !token.name) {
      return false; // Missing basic info
    }

    return true;
  }

  private mapToToken(gmgnToken: GMGNTrendingToken): Token {
    return {
      address: gmgnToken.address,
      symbol: gmgnToken.symbol,
      name: gmgnToken.name,
      price: gmgnToken.price,
      liquidity: gmgnToken.liquidity,
      marketCap: gmgnToken.market_cap,
      volume24h: gmgnToken.volume_24h,
      priceChange24h: gmgnToken.price_change_24h,
      holderCount: gmgnToken.holder_count,
      createdAt: gmgnToken.created_timestamp,
      discoveredAt: Date.now(),
    };
  }
}
