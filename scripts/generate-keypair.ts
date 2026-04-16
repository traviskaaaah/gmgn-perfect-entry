import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Generate Ed25519 keypair for GMGN API authentication
 * This will create:
 * - private.key (keep this SECRET!)
 * - public.key (upload this to GMGN)
 */

function generateKeypair() {
  console.log('🔐 Generating Ed25519 keypair for GMGN API...\n');

  // Generate Ed25519 keypair
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem'
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem'
    }
  });

  // Create keys directory if it doesn't exist
  const keysDir = path.join(process.cwd(), 'keys');
  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true });
  }

  // Save private key
  const privateKeyPath = path.join(keysDir, 'private.key');
  fs.writeFileSync(privateKeyPath, privateKey);
  console.log('✅ Private key saved to:', privateKeyPath);
  console.log('⚠️  KEEP THIS SECRET! Never share or commit to git!\n');

  // Save public key
  const publicKeyPath = path.join(keysDir, 'public.key');
  fs.writeFileSync(publicKeyPath, publicKey);
  console.log('✅ Public key saved to:', publicKeyPath);
  console.log('📋 Copy this public key to GMGN API Management:\n');

  // Display public key
  console.log('─'.repeat(60));
  console.log(publicKey);
  console.log('─'.repeat(60));

  console.log('\n📝 Next steps:');
  console.log('1. Copy the public key above');
  console.log('2. Paste it in GMGN "Upload Public Key" field');
  console.log('3. Fill in Label: "Perfect Entry Bot"');
  console.log('4. Enable Reading: ON');
  console.log('5. Enable Trading: OFF');
  console.log('6. Click Next to get your API Key');
  console.log('7. Add API Key to .env file\n');

  // Add to .gitignore
  const gitignorePath = path.join(process.cwd(), '.gitignore');
  let gitignoreContent = '';
  
  if (fs.existsSync(gitignorePath)) {
    gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
  }

  if (!gitignoreContent.includes('keys/')) {
    fs.appendFileSync(gitignorePath, '\n# GMGN API Keys\nkeys/\n*.key\n');
    console.log('✅ Added keys/ to .gitignore\n');
  }
}

generateKeypair();
