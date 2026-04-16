import { GMGNService } from '../src/services/gmgn.service';
import { AnalyzerService } from '../src/services/analyzer.service';
import { DiscoveryService } from '../src/services/discovery.service';
import { Logger } from '../src/utils/logger';
import { Token } from '../src/models/token.model';

async function testFunctionality() {
  Logger.info('🧪 Testing GMGN Perfect Entry Bot functionality...\n');

  try {
    // Test 1: GMGN API Connection
    Logger.info('Test 1: Testing GMGN API connection...');
    const gmgnService = new GMGNService();
    const trending = await gmgnService.getTrendingTokens();
    Logger.info(`✅ Successfully fetched ${trending.length} trending tokens`);
    
    if (trending.length > 0) {
      Logger.info(`   Sample token: ${trending[0].symbol} (${trending[0].address})`);
    }

    // Test 2: Token Analysis
    if (trending.length > 0) {
      Logger.info('\nTest 2: Testing token analysis...');
      const analyzerService = new AnalyzerService(gmgnService);
      const testToken = trending[0];
      
      Logger.info(`   Analyzing ${testToken.symbol}...`);
      
      // Convert trending token to Token type
      const token: Token = {
        address: testToken.address,
        symbol: testToken.symbol,
        name: testToken.name,
        price: testToken.price,
        liquidity: testToken.liquidity,
        marketCap: testToken.market_cap,
        volume24h: testToken.volume_24h,
        priceChange24h: testToken.price_change_24h,
        holderCount: testToken.holder_count,
        createdAt: testToken.created_timestamp,
        discoveredAt: Date.now(),
      };
      
      const score = await analyzerService.analyzeToken(token);
      
      Logger.info(`✅ Analysis complete!`);
      Logger.info(`   Token: ${testToken.symbol}`);
      Logger.info(`   Score: ${score.total}/100`);
      Logger.info(`   Breakdown:`);
      Logger.info(`     - Holder Distribution: ${score.holderScore}/30`);
      Logger.info(`     - Trading Pattern: ${score.tradingScore}/25`);
      Logger.info(`     - Smart Money: ${score.smartMoneyScore}/25`);
      Logger.info(`     - Security: ${score.securityScore}/20`);
    }

    // Test 3: Discovery Service
    Logger.info('\nTest 3: Testing discovery service...');
    const discoveryService = new DiscoveryService(gmgnService);
    const tokens = await discoveryService.discoverTokens();
    
    Logger.info(`✅ Discovery scan complete!`);
    Logger.info(`   Found ${tokens.length} tokens meeting basic criteria`);
    
    if (tokens.length > 0) {
      Logger.info(`\n   Sample discovered token: ${tokens[0].symbol}`);
      Logger.info(`     Price: $${tokens[0].price}`);
      Logger.info(`     Market Cap: $${tokens[0].marketCap.toLocaleString()}`);
      Logger.info(`     Liquidity: $${tokens[0].liquidity.toLocaleString()}`);
    }

    Logger.info('\n✅ All tests passed! Bot is ready to run.');
    Logger.info('\nNext steps:');
    Logger.info('1. (Optional) Add DISCORD_WEBHOOK_URL to .env for alerts');
    Logger.info('2. Run: npm start');

  } catch (error: any) {
    Logger.error('❌ Test failed:', error.message);
    if (error.response) {
      Logger.error('API Response:', error.response.data);
    }
    process.exit(1);
  }
}

testFunctionality();
