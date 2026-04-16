import axios from 'axios';
import { config } from '../src/config';
import { v4 as uuidv4 } from 'uuid';

async function testRawAPI() {
  const apiKey = config.gmgn.apiKey;
  
  console.log('🔍 Testing GMGN API with raw requests...\n');
  console.log('API Key:', apiKey.substring(0, 15) + '...\n');

  const client = axios.create({
    baseURL: 'https://openapi.gmgn.ai',
    headers: {
      'Accept': 'application/json',
      'X-APIKEY': apiKey,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
    timeout: 10000,
  });

  const authParams = {
    timestamp: Math.floor(Date.now() / 1000).toString(),
    client_id: uuidv4(),
  };

  console.log('Auth params:', authParams, '\n');

  // Test 1: Market Rank (Trending)
  console.log('📊 Test 1: GET /v1/market/rank');
  try {
    const response = await client.get('/v1/market/rank', {
      params: {
        ...authParams,
        chain: 'sol',
        type: '5m',
        limit: 10,
      },
    });
    
    console.log('Status:', response.status);
    console.log('Response data:', JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('❌ Error:', error.response?.status, error.response?.data || error.message);
  }

  console.log('\n' + '='.repeat(60) + '\n');

  // Test 2: Token Info (using a known token)
  console.log('📊 Test 2: GET /v1/token/info');
  try {
    // Using SOL token address as example
    const solAddress = 'So11111111111111111111111111111111111111112';
    const response = await client.get('/v1/token/info', {
      params: {
        ...authParams,
        chain: 'sol',
        address: solAddress,
      },
    });
    
    console.log('Status:', response.status);
    console.log('Response data:', JSON.stringify(response.data, null, 2));
  } catch (error: any) {
    console.error('❌ Error:', error.response?.status, error.response?.data || error.message);
  }
}

testRawAPI().catch(console.error);
