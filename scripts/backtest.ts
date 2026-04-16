import { GMGNService } from '../src/services/gmgn.service';
import { AnalyzerService } from '../src/services/analyzer.service';
import { Logger } from '../src/utils/logger';

interface BacktestResult {
  tokenSymbol: string;
  tokenAddress: string;
  entryPrice: number;
  currentPrice: number;
  priceChange: number;
  score: number;
  liquidity: number;
  marketCap: number;
}

async function runBacktest() {
  Logger.info('🔬 Starting Backtest Analysis...\n');
  Logger.info('This backtest analyzes current trending tokens and shows which ones');
  Logger.info('would have been flagged as good entry opportunities.\n');

  const gmgnService = new GMGNService();
  const analyzerService = new AnalyzerService(gmgnService);

  try {
    // Fetch trending tokens from different timeframes
    Logger.info('📊 Fetching trending tokens...');
    const tokens5m = await gmgnService.getTrendingTokens('5m', 30);
    const tokens1h = await gmgnService.getTrendingTokens('1h', 30);
    
    // Combine and deduplicate
    const allTokens = [...tokens5m, ...tokens1h];
    const uniqueTokens = Array.from(
      new Map(allTokens.map(t => [t.address, t])).values()
    );

    Logger.info(`Found ${uniqueTokens.length} unique tokens to analyze\n`);

    const results: BacktestResult[] = [];
    let analyzed = 0;

    for (const token of uniqueTokens.slice(0, 20)) { // Analyze top 20 to avoid rate limits
      try {
        Logger.info(`Analyzing ${token.symbol} (${analyzed + 1}/${Math.min(20, uniqueTokens.length)})...`);
        
        // Map GMGNTrendingToken to Token format
        const mappedToken = {
          address: token.address,
          symbol: token.symbol,
          name: token.name,
          price: token.price,
          liquidity: token.liquidity,
          marketCap: token.market_cap,
          volume24h: token.volume_24h,
          priceChange24h: token.price_change_24h || 0,
          holderCount: token.holder_count,
          createdAt: token.created_timestamp,
          discoveredAt: Date.now(),
        };
        
        const score = await analyzerService.analyzeToken(mappedToken);
        
        results.push({
          tokenSymbol: token.symbol,
          tokenAddress: token.address,
          entryPrice: token.price,
          currentPrice: token.price,
          priceChange: token.price_change_24h || 0,
          score: score.total,
          liquidity: token.liquidity,
          marketCap: token.market_cap,
        });

        analyzed++;
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error: any) {
        Logger.error(`Failed to analyze ${token.symbol}`, error.message);
      }
    }

    // Sort by score
    results.sort((a, b) => b.score - a.score);

    // Display results
    Logger.info('\n' + '='.repeat(80));
    Logger.info('📈 BACKTEST RESULTS');
    Logger.info('='.repeat(80) + '\n');

    Logger.info('🏆 TOP SCORING TOKENS (Best Entry Opportunities):');
    Logger.info('-'.repeat(80));
    
    const topTokens = results.filter(r => r.score >= 60);
    if (topTokens.length > 0) {
      topTokens.forEach((result, index) => {
        const quality = result.score >= 80 ? '🟢 STRONG' : '🟡 WATCH';
        Logger.info(`\n${index + 1}. ${result.tokenSymbol} - Score: ${result.score}/100 ${quality}`);
        Logger.info(`   Address: ${result.tokenAddress}`);
        Logger.info(`   Price: $${result.entryPrice.toFixed(8)}`);
        Logger.info(`   24h Change: ${result.priceChange > 0 ? '+' : ''}${result.priceChange.toFixed(2)}%`);
        Logger.info(`   Liquidity: $${result.liquidity.toLocaleString()}`);
        Logger.info(`   Market Cap: $${result.marketCap.toLocaleString()}`);
      });
    } else {
      Logger.info('   No tokens scored above 60 in this sample.');
    }

    Logger.info('\n' + '-'.repeat(80));
    Logger.info('⚠️  MEDIUM SCORING TOKENS (Proceed with Caution):');
    Logger.info('-'.repeat(80));
    
    const mediumTokens = results.filter(r => r.score >= 40 && r.score < 60);
    if (mediumTokens.length > 0) {
      mediumTokens.slice(0, 5).forEach((result, index) => {
        Logger.info(`\n${index + 1}. ${result.tokenSymbol} - Score: ${result.score}/100`);
        Logger.info(`   24h Change: ${result.priceChange > 0 ? '+' : ''}${result.priceChange.toFixed(2)}%`);
      });
    } else {
      Logger.info('   No tokens in this range.');
    }

    Logger.info('\n' + '-'.repeat(80));
    Logger.info('❌ LOW SCORING TOKENS (Avoid):');
    Logger.info('-'.repeat(80));
    
    const lowTokens = results.filter(r => r.score < 40);
    Logger.info(`   ${lowTokens.length} tokens scored below 40 (not shown for brevity)`);

    // Summary statistics
    Logger.info('\n' + '='.repeat(80));
    Logger.info('📊 SUMMARY STATISTICS');
    Logger.info('='.repeat(80));
    Logger.info(`Total Tokens Analyzed: ${results.length}`);
    Logger.info(`Strong Entry Signals (≥80): ${results.filter(r => r.score >= 80).length}`);
    Logger.info(`Watch Signals (60-79): ${results.filter(r => r.score >= 60 && r.score < 80).length}`);
    Logger.info(`Avoid Signals (<60): ${results.filter(r => r.score < 60).length}`);
    
    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    Logger.info(`Average Score: ${avgScore.toFixed(1)}/100`);

    // Performance insight
    Logger.info('\n' + '='.repeat(80));
    Logger.info('💡 KEY INSIGHTS');
    Logger.info('='.repeat(80));
    
    const positiveTokens = results.filter(r => r.priceChange > 0);
    const highScorePositive = results.filter(r => r.score >= 60 && r.priceChange > 0);
    
    Logger.info(`Tokens with positive 24h change: ${positiveTokens.length}/${results.length}`);
    Logger.info(`High-scoring tokens with positive change: ${highScorePositive.length}/${topTokens.length}`);
    
    if (topTokens.length > 0) {
      const avgChangeTop = topTokens.reduce((sum, r) => sum + r.priceChange, 0) / topTokens.length;
      Logger.info(`Average 24h change for top-scoring tokens: ${avgChangeTop > 0 ? '+' : ''}${avgChangeTop.toFixed(2)}%`);
    }

    Logger.info('\n✅ Backtest completed successfully!\n');

  } catch (error: any) {
    Logger.error('Backtest failed', error);
    process.exit(1);
  }
}

runBacktest();
