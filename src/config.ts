import dotenv from 'dotenv';

dotenv.config();

export const config = {
  gmgn: {
    apiKey: process.env.GMGN_API_KEY || '',
    baseUrl: 'https://gmgn.ai/api',
  },
  bot: {
    scanIntervalSeconds: parseInt(process.env.SCAN_INTERVAL_SECONDS || '30'),
    minLiquidityUsd: parseInt(process.env.MIN_LIQUIDITY_USD || '10000'),
    maxTokenAgeHours: parseInt(process.env.MAX_TOKEN_AGE_HOURS || '2'),
    minEntryScore: parseInt(process.env.MIN_ENTRY_SCORE || '80'),
  },
  alerts: {
    discordWebhook: process.env.DISCORD_WEBHOOK_URL || '',
  },
  database: {
    path: process.env.DB_PATH || './data/signals.db',
  },
};
