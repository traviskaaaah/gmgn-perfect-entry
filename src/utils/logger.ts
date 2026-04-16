export class Logger {
  private static formatTime(): string {
    return new Date().toISOString();
  }

  static info(message: string, data?: any) {
    console.log(`[${this.formatTime()}] ℹ️  ${message}`);
    if (data) console.log(data);
  }

  static success(message: string, data?: any) {
    console.log(`[${this.formatTime()}] ✅ ${message}`);
    if (data) console.log(data);
  }

  static warn(message: string, data?: any) {
    console.warn(`[${this.formatTime()}] ⚠️  ${message}`);
    if (data) console.warn(data);
  }

  static error(message: string, error?: any) {
    console.error(`[${this.formatTime()}] ❌ ${message}`);
    if (error) console.error(error);
  }

  static signal(symbol: string, score: number, quality: string) {
    const emoji = quality === 'STRONG' ? '🟢' : quality === 'WATCH' ? '🟡' : '🔴';
    console.log(`[${this.formatTime()}] ${emoji} ${symbol} - Score: ${score} (${quality})`);
  }
}
