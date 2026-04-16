import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config';
import { Signal } from '../models/signal.model';

interface DatabaseSchema {
  signals: Signal[];
  nextId: number;
}

export class DatabaseService {
  private dbPath: string;
  private data!: DatabaseSchema;

  constructor() {
    this.dbPath = config.database.path.replace('.db', '.json');
    this.initialize();
  }

  private initialize() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.dbPath)) {
      const content = fs.readFileSync(this.dbPath, 'utf-8');
      this.data = JSON.parse(content);
    } else {
      this.data = { signals: [], nextId: 1 };
      this.save();
    }
  }

  private save() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2));
  }

  saveSignal(signal: Signal): number {
    const existing = this.data.signals.find(
      s => s.tokenAddress === signal.tokenAddress && s.timestamp === signal.timestamp
    );

    if (existing) {
      return existing.id!;
    }

    const id = this.data.nextId++;
    const signalWithId = { ...signal, id };
    this.data.signals.push(signalWithId);
    this.save();
    return id;
  }

  updateSignalPerformance(
    id: number,
    field: 'price5m' | 'price15m' | 'price1h' | 'price24h',
    price: number,
    returnPct: number
  ) {
    const signal = this.data.signals.find(s => s.id === id);
    if (signal) {
      (signal as any)[field] = price;
      const returnField = field.replace('price', 'return') as 'return5m' | 'return15m' | 'return1h' | 'return24h';
      (signal as any)[returnField] = returnPct;
      this.save();
    }
  }

  getRecentSignals(limit: number = 100): Signal[] {
    return this.data.signals
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  getSignalsByScore(minScore: number, limit: number = 50): Signal[] {
    return this.data.signals
      .filter(s => s.score >= minScore)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  getSignalsForBacktest(startTime: number, endTime: number): Signal[] {
    return this.data.signals
      .filter(s => s.timestamp >= startTime && s.timestamp <= endTime)
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  close() {
    this.save();
  }
}
