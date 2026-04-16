import cron from 'node-cron';
import { GMGNService } from './services/gmgn.service';
import { DiscoveryService } from './services/discovery.service';
import { AnalyzerService } from './services/analyzer.service';
import { AlertService } from './services/alert.service';
import { DatabaseService } from './utils/database';
import { Logger } from './utils/logger';
import { config } from './config';
import { Signal, getSignalQuality } from './models/signal.model';

class PerfectEntryBot {
  private gmgnService: GMGNService;
  private discoveryService: DiscoveryService;
  private analyzerService: AnalyzerService;
  private alertService: AlertService;
  private db: DatabaseService;
  private isRunning = false;

  constructor() {
    this.gmgnService = new GMGNService();
    this.discoveryService = new DiscoveryService(this.gmgnService);
    this.analyzerService = new AnalyzerService(this.gmgnService);
    this.alertService = new AlertService();
    this.db = new DatabaseService();
  }

  async start() {
    Logger.info('🚀 GMGN Perfect Entry Bot Starting...');
    Logger.info(`Scan interval: ${config.bot.scanIntervalSeconds}s`);
    Logger.info(`Min entry score: ${config.bot.minEntryScore}`);
    Logger.info(`Min liquidity: $${config.bot.minLiquidityUsd}`);
    Logger.info(`Max token age: ${config.bot.maxTokenAgeHours}h`);

    // Run immediately on start
    await this.scan();

    // Schedule periodic scans
    const cronExpression = `*/${config.bot.scanIntervalSeconds} * * * * *`;
    cron.schedule(cronExpression, async () => {
      if (!this.isRunning) {
        await this.scan();
      }
    });

    Logger.success('Bot is running. Press Ctrl+C to stop.');
  }

  private async scan() {
    this.isRunning = true;
    
    try {
      Logger.info('--- Starting scan cycle ---');

      // Discover tokens
      const tokens = await this.discoveryService.discoverTokens();

      if (tokens.length === 0) {
        Logger.warn('No tokens found in this cycle');
        return;
      }

      // Analyze each token
      for (const token of tokens) {
        try {
          const score = await this.analyzerService.analyzeToken(token);
          const quality = getSignalQuality(score.total);

          Logger.signal(token.symbol, score.total, quality);

          // Save signal to database
          const signal: Signal = {
            tokenAddress: token.address,
            tokenSymbol: token.symbol,
            tokenName: token.name,
            score: score.total,
            price: token.price,
            liquidity: token.liquidity,
            marketCap: token.marketCap,
            timestamp: Date.now(),
            alertSent: false,
          };

          const signalId = this.db.saveSignal(signal);

          // Send alert if score is high enough
          if (score.total >= config.bot.minEntryScore) {
            await this.alertService.sendAlert(signal, score);
            signal.alertSent = true;
          }

          // Small delay to avoid rate limiting
          await this.sleep(1000);
        } catch (error: any) {
          Logger.error(`Error analyzing ${token.symbol}`, error.message);
        }
      }

      Logger.info('--- Scan cycle completed ---\n');
    } catch (error: any) {
      Logger.error('Error in scan cycle', error);
    } finally {
      this.isRunning = false;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  stop() {
    Logger.info('Stopping bot...');
    this.db.close();
    process.exit(0);
  }
}

// Start the bot
const bot = new PerfectEntryBot();

// Handle graceful shutdown
process.on('SIGINT', () => {
  bot.stop();
});

process.on('SIGTERM', () => {
  bot.stop();
});

// Start
bot.start().catch(error => {
  Logger.error('Fatal error', error);
  process.exit(1);
});
