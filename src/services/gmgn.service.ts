import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { Logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export interface GMGNTrendingToken {
  address: string;
  symbol: string;
  name: string;
  price: number;
  liquidity: number;
  market_cap: number;
  volume_24h: number;
  price_change_24h: number;
  holder_count: number;
  created_timestamp: number;
}

export interface GMGNTokenInfo {
  address: string;
  symbol: string;
  name: string;
  price: number;
  liquidity: number;
  market_cap: number;
  volume_24h: number;
  holder_count: number;
  created_timestamp: number;
}

export interface GMGNHolder {
  address: string;
  balance: number;
  percentage: number;
}

export interface GMGNTrader {
  address: string;
  realized_profit: number;
  unrealized_profit: number;
  total_profit: number;
  win_rate: number;
  buy_amount: number;
  sell_amount: number;
  is_smart_money: boolean;
}

export interface GMGNSecurityInfo {
  is_honeypot: boolean;
  is_open_source: boolean;
  is_proxy: boolean;
  is_mintable: boolean;
  can_take_back_ownership: boolean;
  owner_address: string;
  creator_address: string;
  liquidity_locked: boolean;
}

export class GMGNService {
  private client: AxiosInstance;
  private apiKey: string;
  private lastRequestTime: number = 0;
  private minRequestInterval: number = 200; // 200ms between requests

  constructor() {
    this.apiKey = config.gmgn.apiKey;
    this.client = axios.create({
      baseURL: 'https://openapi.gmgn.ai',
      headers: {
        'Accept': 'application/json',
        'X-APIKEY': this.apiKey,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000,
    });
  }

  private async rateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.minRequestInterval) {
      await new Promise(resolve => setTimeout(resolve, this.minRequestInterval - timeSinceLastRequest));
    }
    this.lastRequestTime = Date.now();
  }

  private getAuthParams() {
    return {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      client_id: uuidv4(),
    };
  }

  async getTrendingTokens(period: '1m' | '5m' | '1h' = '5m', limit: number = 50): Promise<GMGNTrendingToken[]> {
    try {
      await this.rateLimit();
      const typeMap = { '1m': '1m', '5m': '5m', '1h': '1h' };
      const response = await this.client.get('/v1/market/rank', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          type: typeMap[period],
          limit,
        },
      });

      if (response.data?.data?.data?.rank) {
        return response.data.data.data.rank;
      }
      return [];
    } catch (error: any) {
      Logger.error('Failed to fetch trending tokens', error.message);
      return [];
    }
  }

  async getTokenInfo(address: string): Promise<GMGNTokenInfo | null> {
    try {
      await this.rateLimit();
      const response = await this.client.get('/v1/token/info', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          address,
        },
      });
      
      if (response.data?.data?.data?.token) {
        return response.data.data.data.token;
      }
      return null;
    } catch (error: any) {
      Logger.error(`Failed to fetch token info for ${address}`, error.message);
      return null;
    }
  }

  async getHolders(address: string, limit: number = 100): Promise<GMGNHolder[]> {
    try {
      await this.rateLimit();
      const response = await this.client.get('/v1/market/token_top_holders', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          address,
          limit,
        },
      });

      if (response.data?.data?.data?.holders) {
        return response.data.data.data.holders;
      }
      return [];
    } catch (error: any) {
      Logger.error(`Failed to fetch holders for ${address}`, error.message);
      return [];
    }
  }

  async getTopTraders(address: string, limit: number = 50): Promise<GMGNTrader[]> {
    try {
      await this.rateLimit();
      const response = await this.client.get('/v1/market/token_top_traders', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          address,
          limit,
        },
      });

      if (response.data?.data?.data?.traders) {
        return response.data.data.data.traders;
      }
      return [];
    } catch (error: any) {
      Logger.error(`Failed to fetch traders for ${address}`, error.message);
      return [];
    }
  }

  async getSecurityInfo(address: string): Promise<GMGNSecurityInfo | null> {
    try {
      await this.rateLimit();
      const response = await this.client.get('/v1/token/security', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          address,
        },
      });
      
      if (response.data?.data?.data) {
        return response.data.data.data;
      }
      return null;
    } catch (error: any) {
      Logger.error(`Failed to fetch security info for ${address}`, error.message);
      return null;
    }
  }

  async getKlineData(address: string, interval: '5m' | '15m' | '1h' = '5m', limit: number = 20) {
    try {
      await this.rateLimit();
      const response = await this.client.get('/v1/market/kline', {
        params: {
          ...this.getAuthParams(),
          chain: 'sol',
          address,
          interval,
          limit,
        },
      });

      if (response.data?.data?.data) {
        return response.data.data.data;
      }
      return [];
    } catch (error: any) {
      Logger.error(`Failed to fetch kline data for ${address}`, error.message);
      return [];
    }
  }
}
