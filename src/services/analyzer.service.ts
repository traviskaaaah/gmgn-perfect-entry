import { GMGNService, GMGNHolder, GMGNTrader, GMGNSecurityInfo } from './gmgn.service';
import { Token, EntryScore, HolderDistribution, TradingPattern, SmartMoneyMetrics, SecurityMetrics } from '../models/token.model';
import { Logger } from '../utils/logger';

export class AnalyzerService {
  constructor(private gmgnService: GMGNService) {}

  async analyzeToken(token: Token): Promise<EntryScore> {
    Logger.info(`Analyzing ${token.symbol} (${token.address})`);

    const [holders, traders, security, klineData] = await Promise.all([
      this.gmgnService.getHolders(token.address, 100),
      this.gmgnService.getTopTraders(token.address, 50),
      this.gmgnService.getSecurityInfo(token.address),
      this.gmgnService.getKlineData(token.address, '5m', 20),
    ]);

    const holderDistribution = this.analyzeHolderDistribution(holders, token);
    const tradingPattern = this.analyzeTradingPattern(klineData, token);
    const smartMoney = this.analyzeSmartMoney(traders);
    const securityMetrics = this.analyzeSecurityMetrics(security, token);

    const holderScore = this.calculateHolderScore(holderDistribution);
    const tradingScore = this.calculateTradingScore(tradingPattern);
    const smartMoneyScore = this.calculateSmartMoneyScore(smartMoney);
    const securityScore = this.calculateSecurityScore(securityMetrics);

    const total = holderScore + tradingScore + smartMoneyScore + securityScore;

    return {
      total: Math.round(total),
      holderScore,
      tradingScore,
      smartMoneyScore,
      securityScore,
      breakdown: {
        holderDistribution,
        tradingPattern,
        smartMoney,
        security: securityMetrics,
      },
    };
  }

  private analyzeHolderDistribution(holders: GMGNHolder[], token: Token): HolderDistribution {
    if (holders.length === 0) {
      return {
        top10Percentage: 100,
        topHolderPercentage: 100,
        holderCount: token.holderCount || 0,
        holderGrowth: 0,
      };
    }

    const top10 = holders.slice(0, 10);
    const top10Percentage = top10.reduce((sum, h) => sum + h.percentage, 0);
    const topHolderPercentage = holders[0]?.percentage || 0;

    return {
      top10Percentage,
      topHolderPercentage,
      holderCount: token.holderCount || holders.length,
      holderGrowth: 0, // Would need historical data
    };
  }

  private analyzeTradingPattern(klineData: any[], token: Token): TradingPattern {
    if (klineData.length < 5) {
      return {
        volumeConsistency: 0,
        priceStability: 0,
        buyPressure: 0.5,
      };
    }

    // Calculate volume consistency (lower std dev = more consistent)
    const volumes = klineData.map((k: any) => k.volume || 0);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const volumeStdDev = Math.sqrt(
      volumes.reduce((sum, v) => sum + Math.pow(v - avgVolume, 2), 0) / volumes.length
    );
    const volumeConsistency = avgVolume > 0 ? Math.max(0, 1 - volumeStdDev / avgVolume) : 0;

    // Calculate price stability (avoid huge pumps)
    const prices = klineData.map((k: any) => k.close || 0);
    const maxPrice = Math.max(...prices);
    const minPrice = Math.min(...prices);
    const priceRange = maxPrice > 0 ? (maxPrice - minPrice) / minPrice : 0;
    const priceStability = Math.max(0, 1 - Math.min(priceRange / 10, 1)); // Penalize >10x moves

    // Estimate buy pressure from recent candles
    const recentCandles = klineData.slice(-5);
    const greenCandles = recentCandles.filter((k: any) => (k.close || 0) >= (k.open || 0)).length;
    const buyPressure = greenCandles / recentCandles.length;

    return {
      volumeConsistency,
      priceStability,
      buyPressure,
    };
  }

  private analyzeSmartMoney(traders: GMGNTrader[]): SmartMoneyMetrics {
    if (traders.length === 0) {
      return {
        smartMoneyPresent: false,
        topTraderCount: 0,
        avgWinRate: 0,
        stillHolding: false,
      };
    }

    const smartMoneyTraders = traders.filter(t => t.is_smart_money || t.win_rate > 0.6);
    const topTraders = traders.slice(0, 10);
    const avgWinRate = topTraders.reduce((sum, t) => sum + (t.win_rate || 0), 0) / topTraders.length;
    
    // Check if top traders still holding (unrealized profit > 0)
    const stillHolding = topTraders.some(t => t.unrealized_profit > 0);

    return {
      smartMoneyPresent: smartMoneyTraders.length > 0,
      topTraderCount: smartMoneyTraders.length,
      avgWinRate,
      stillHolding,
    };
  }

  private analyzeSecurityMetrics(security: GMGNSecurityInfo | null, token: Token): SecurityMetrics {
    if (!security) {
      return {
        liquidityLocked: false,
        hasRedFlags: true,
        liquidityDepth: token.liquidity || 0,
      };
    }

    const hasRedFlags = 
      security.is_honeypot ||
      security.is_mintable ||
      security.can_take_back_ownership;

    return {
      liquidityLocked: security.liquidity_locked,
      hasRedFlags,
      liquidityDepth: token.liquidity || 0,
    };
  }

  private calculateHolderScore(dist: HolderDistribution): number {
    let score = 0;

    // Top 10 holders < 40% supply (+15 points)
    if (dist.top10Percentage < 40) score += 15;
    else if (dist.top10Percentage < 50) score += 10;
    else if (dist.top10Percentage < 60) score += 5;

    // No single holder > 15% (+10 points)
    if (dist.topHolderPercentage < 15) score += 10;
    else if (dist.topHolderPercentage < 20) score += 5;

    // Decent holder count (+5 points)
    if (dist.holderCount > 100) score += 5;
    else if (dist.holderCount > 50) score += 3;

    return Math.min(score, 30);
  }

  private calculateTradingScore(pattern: TradingPattern): number {
    let score = 0;

    // Volume consistency (+10 points)
    score += pattern.volumeConsistency * 10;

    // Price stability (+10 points)
    score += pattern.priceStability * 10;

    // Buy pressure (+5 points)
    if (pattern.buyPressure > 0.6) score += 5;
    else if (pattern.buyPressure > 0.5) score += 3;

    return Math.min(score, 25);
  }

  private calculateSmartMoneyScore(sm: SmartMoneyMetrics): number {
    let score = 0;

    // Smart money present (+15 points)
    if (sm.topTraderCount >= 5) score += 15;
    else if (sm.topTraderCount >= 3) score += 10;
    else if (sm.topTraderCount >= 1) score += 5;

    // Still holding (+10 points)
    if (sm.stillHolding) score += 10;

    return Math.min(score, 25);
  }

  private calculateSecurityScore(sec: SecurityMetrics): number {
    let score = 0;

    // Liquidity locked (+10 points)
    if (sec.liquidityLocked) score += 10;

    // No red flags (+5 points)
    if (!sec.hasRedFlags) score += 5;

    // Sufficient liquidity (+5 points)
    if (sec.liquidityDepth > 50000) score += 5;
    else if (sec.liquidityDepth > 20000) score += 3;

    return Math.min(score, 20);
  }
}
