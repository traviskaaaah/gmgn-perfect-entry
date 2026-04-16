export interface Signal {
  id?: number;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  score: number;
  price: number;
  liquidity: number;
  marketCap: number;
  timestamp: number;
  alertSent: boolean;
  
  // Performance tracking (filled later)
  price5m?: number;
  price15m?: number;
  price1h?: number;
  price24h?: number;
  return5m?: number;
  return15m?: number;
  return1h?: number;
  return24h?: number;
}

export enum SignalQuality {
  STRONG = 'STRONG',
  WATCH = 'WATCH',
  AVOID = 'AVOID',
}

export function getSignalQuality(score: number): SignalQuality {
  if (score >= 80) return SignalQuality.STRONG;
  if (score >= 60) return SignalQuality.WATCH;
  return SignalQuality.AVOID;
}
