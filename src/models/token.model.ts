export interface Token {
  address: string;
  symbol: string;
  name: string;
  price: number;
  liquidity: number;
  marketCap: number;
  volume24h: number;
  priceChange24h: number;
  holderCount: number;
  createdAt: number;
  discoveredAt: number;
}

export interface HolderDistribution {
  top10Percentage: number;
  topHolderPercentage: number;
  holderCount: number;
  holderGrowth: number;
}

export interface TradingPattern {
  volumeConsistency: number;
  priceStability: number;
  buyPressure: number;
}

export interface SmartMoneyMetrics {
  smartMoneyPresent: boolean;
  topTraderCount: number;
  avgWinRate: number;
  stillHolding: boolean;
}

export interface SecurityMetrics {
  liquidityLocked: boolean;
  hasRedFlags: boolean;
  liquidityDepth: number;
}

export interface EntryScore {
  total: number;
  holderScore: number;
  tradingScore: number;
  smartMoneyScore: number;
  securityScore: number;
  breakdown: {
    holderDistribution: HolderDistribution;
    tradingPattern: TradingPattern;
    smartMoney: SmartMoneyMetrics;
    security: SecurityMetrics;
  };
}
