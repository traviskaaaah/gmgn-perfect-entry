import { DatabaseService } from './utils/database';
import { Logger } from './utils/logger';
import { getSignalQuality } from './models/signal.model';

interface BacktestResult {
  totalSignals: number;
  strongSignals: number;
  watchSignals: number;
  avgScore: number;
  scoreDistribution: {
    '80-100': number;
    '60-79': number;
    '0-59': number;
  };
  performance: {
    avg5m: number;
    avg15m: number;
    avg1h: number;
    avg24h: number;
  };
  topPerformers: Array<{
    symbol: string;
    score: number;
    return24h: number;
  }>;
}

class BacktestService {
  private db: DatabaseService;

  constructor() {
    this.db = new DatabaseService();
  }

  async runBacktest(days: number = 7): Promise<BacktestResult> {
    Logger.info(`Running backtest for last ${days} days...`);

    const endTime = Date.now();
    const startTime = endTime - days * 24 * 60 * 60 * 1000;

    const signals = this.db.getSignalsForBacktest(startTime, endTime);

    if (signals.length === 0) {
      Logger.warn('No signals found in the specified time range');
      return this.emptyResult();
    }

    Logger.info(`Found ${signals.length} signals to analyze`);

    // Calculate statistics
    const strongSignals = signals.filter(s => s.score >= 80).length;
    const watchSignals = signals.filter(s => s.score >= 60 && s.score < 80).length;
    const avgScore = signals.reduce((sum, s) => sum + s.score, 0) / signals.length;

    const scoreDistribution = {
      '80-100': signals.filter(s => s.score >= 80).length,
      '60-79': signals.filter(s => s.score >= 60 && s.score < 80).length,
      '0-59': signals.filter(s => s.score < 60).length,
    };

    // Calculate performance (if we have return data)
    const signalsWithReturns = signals.filter(s => s.return24h !== null && s.return24h !== undefined);
    
    const performance = {
      avg5m: this.calculateAvgReturn(signals, 'return5m'),
      avg15m: this.calculateAvgReturn(signals, 'return15m'),
      avg1h: this.calculateAvgReturn(signals, 'return1h'),
      avg24h: this.calculateAvgReturn(signals, 'return24h'),
    };

    // Find top performers
    const topPerformers = signals
      .filter(s => s.return24h !== null && s.return24h !== undefined)
      .sort((a, b) => (b.return24h || 0) - (a.return24h || 0))
      .slice(0, 10)
      .map(s => ({
        symbol: s.tokenSymbol,
        score: s.score,
        return24h: s.return24h || 0,
      }));

    const result: BacktestResult = {
      totalSignals: signals.length,
      strongSignals,
      watchSignals,
      avgScore,
      scoreDistribution,
      performance,
      topPerformers,
    };

    this.printResults(result);

    return result;
  }

  private calculateAvgReturn(signals: any[], field: string): number {
    const validSignals = signals.filter(s => s[field] !== null && s[field] !== undefined);
    if (validSignals.length === 0) return 0;
    return validSignals.reduce((sum, s) => sum + s[field], 0) / validSignals.length;
  }

  private emptyResult(): BacktestResult {
    return {
      totalSignals: 0,
      strongSignals: 0,
      watchSignals: 0,
      avgScore: 0,
      scoreDistribution: { '80-100': 0, '60-79': 0, '0-59': 0 },
      performance: { avg5m: 0, avg15m: 0, avg1h: 0, avg24h: 0 },
      topPerformers: [],
    };
  }

  private printResults(result: BacktestResult) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 BACKTEST RESULTS');
    console.log('='.repeat(60));
    
    console.log('\n📈 Signal Statistics:');
    console.log(`  Total Signals: ${result.totalSignals}`);
    console.log(`  🟢 Strong (≥80): ${result.strongSignals} (${((result.strongSignals / result.totalSignals) * 100).toFixed(1)}%)`);
    console.log(`  🟡 Watch (60-79): ${result.watchSignals} (${((result.watchSignals / result.totalSignals) * 100).toFixed(1)}%)`);
    console.log(`  Average Score: ${result.avgScore.toFixed(1)}`);

    console.log('\n📊 Score Distribution:');
    console.log(`  80-100: ${result.scoreDistribution['80-100']} signals`);
    console.log(`  60-79:  ${result.scoreDistribution['60-79']} signals`);
    console.log(`  0-59:   ${result.scoreDistribution['0-59']} signals`);

    if (result.performance.avg24h !== 0) {
      console.log('\n💰 Average Returns:');
      console.log(`  5 minutes:  ${result.performance.avg5m > 0 ? '+' : ''}${result.performance.avg5m.toFixed(2)}%`);
      console.log(`  15 minutes: ${result.performance.avg15m > 0 ? '+' : ''}${result.performance.avg15m.toFixed(2)}%`);
      console.log(`  1 hour:     ${result.performance.avg1h > 0 ? '+' : ''}${result.performance.avg1h.toFixed(2)}%`);
      console.log(`  24 hours:   ${result.performance.avg24h > 0 ? '+' : ''}${result.performance.avg24h.toFixed(2)}%`);
    }

    if (result.topPerformers.length > 0) {
      console.log('\n🏆 Top Performers (24h):');
      result.topPerformers.forEach((p, i) => {
        console.log(`  ${i + 1}. ${p.symbol} - Score: ${p.score} - Return: +${p.return24h.toFixed(2)}%`);
      });
    }

    console.log('\n' + '='.repeat(60) + '\n');
  }

  close() {
    this.db.close();
  }
}

// Run backtest
const backtester = new BacktestService();

const days = parseInt(process.argv[2]) || 7;

backtester.runBacktest(days)
  .then(() => {
    backtester.close();
    process.exit(0);
  })
  .catch(error => {
    Logger.error('Backtest failed', error);
    backtester.close();
    process.exit(1);
  });
