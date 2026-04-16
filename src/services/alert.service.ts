import axios from 'axios';
import { config } from '../config';
import { Signal, getSignalQuality } from '../models/signal.model';
import { Logger } from '../utils/logger';

export class AlertService {
  async sendAlert(signal: Signal, scoreBreakdown?: any) {
    const quality = getSignalQuality(signal.score);
    
    // Only send alerts for STRONG signals
    if (quality !== 'STRONG') {
      return;
    }

    Logger.signal(signal.tokenSymbol, signal.score, quality);

    if (config.alerts.discordWebhook) {
      await this.sendDiscordAlert(signal, scoreBreakdown);
    }
  }

  private async sendDiscordAlert(signal: Signal, scoreBreakdown?: any) {
    try {
      const quality = getSignalQuality(signal.score);
      const emoji = quality === 'STRONG' ? '🟢' : '🟡';
      
      const embed = {
        title: `${emoji} Perfect Entry Signal: ${signal.tokenSymbol}`,
        description: `**${signal.tokenName}**\nEntry Score: **${signal.score}/100**`,
        color: quality === 'STRONG' ? 0x00ff00 : 0xffff00,
        fields: [
          {
            name: '💰 Price',
            value: `$${signal.price.toFixed(8)}`,
            inline: true,
          },
          {
            name: '💧 Liquidity',
            value: `$${this.formatNumber(signal.liquidity)}`,
            inline: true,
          },
          {
            name: '📊 Market Cap',
            value: `$${this.formatNumber(signal.marketCap)}`,
            inline: true,
          },
        ],
        footer: {
          text: `Token: ${signal.tokenAddress}`,
        },
        timestamp: new Date(signal.timestamp).toISOString(),
      };

      if (scoreBreakdown) {
        embed.fields.push(
          {
            name: '📈 Score Breakdown',
            value: [
              `Holder Distribution: ${scoreBreakdown.holderScore}/30`,
              `Trading Pattern: ${scoreBreakdown.tradingScore}/25`,
              `Smart Money: ${scoreBreakdown.smartMoneyScore}/25`,
              `Security: ${scoreBreakdown.securityScore}/20`,
            ].join('\n'),
            inline: false,
          }
        );
      }

      embed.fields.push({
        name: '🔗 Links',
        value: [
          `[GMGN](https://gmgn.ai/sol/token/${signal.tokenAddress})`,
          `[Birdeye](https://birdeye.so/token/${signal.tokenAddress})`,
          `[DexScreener](https://dexscreener.com/solana/${signal.tokenAddress})`,
        ].join(' | '),
        inline: false,
      });

      await axios.post(config.alerts.discordWebhook, {
        embeds: [embed],
      });

      Logger.success(`Discord alert sent for ${signal.tokenSymbol}`);
    } catch (error: any) {
      Logger.error('Failed to send Discord alert', error.message);
    }
  }

  private formatNumber(num: number): string {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(2)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(2)}K`;
    }
    return num.toFixed(2);
  }
}
