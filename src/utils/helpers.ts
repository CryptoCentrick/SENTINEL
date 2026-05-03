import type { Bar } from "../types/market";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values: number[]): number {
  if (values.length < 2) {
    return 0;
  }
  const avg = mean(values);
  const variance = mean(values.map((value) => (value - avg) ** 2));
  return Math.sqrt(variance);
}

export function safeDivide(numerator: number, denominator: number, fallback = 0): number {
  return denominator === 0 ? fallback : numerator / denominator;
}

export function ema(values: number[], period: number): number {
  if (values.length === 0) {
    return 0;
  }
  const smoothing = 2 / (period + 1);
  let current = values[0] ?? 0;
  for (let index = 1; index < values.length; index += 1) {
    current = (values[index] ?? current) * smoothing + current * (1 - smoothing);
  }
  return current;
}

export function highestHigh(bars: Bar[], lookback: number): number {
  return Math.max(...bars.slice(-lookback).map((bar) => bar.high));
}

export function lowestLow(bars: Bar[], lookback: number): number {
  return Math.min(...bars.slice(-lookback).map((bar) => bar.low));
}

export function calculateAtr(bars: Bar[], period = 14): number {
  if (bars.length < 2) {
    return 0;
  }
  const trueRanges: number[] = [];
  const start = Math.max(1, bars.length - period);
  for (let index = start; index < bars.length; index += 1) {
    const current = bars[index];
    const previous = bars[index - 1];
    if (!current || !previous) {
      continue;
    }
    trueRanges.push(
      Math.max(
        current.high - current.low,
        Math.abs(current.high - previous.close),
        Math.abs(current.low - previous.close)
      )
    );
  }
  return mean(trueRanges);
}

export function calculateRsi(bars: Bar[], period = 14): number {
  if (bars.length <= period) {
    return 50;
  }
  const closes = bars.map((bar) => bar.close);
  let gains = 0;
  let losses = 0;
  const start = closes.length - period;
  for (let index = start; index < closes.length; index += 1) {
    const current = closes[index];
    const previous = closes[index - 1];
    if (current === undefined || previous === undefined) {
      continue;
    }
    const delta = current - previous;
    if (delta >= 0) {
      gains += delta;
    } else {
      losses += Math.abs(delta);
    }
  }
  if (losses === 0) {
    return 100;
  }
  const relativeStrength = gains / losses;
  return 100 - 100 / (1 + relativeStrength);
}

export function parsePositiveNumber(raw: string | undefined): number | null {
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function formatCurrency(value: number): string {
  return `$${roundTo(value, 2).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
}

export function formatPercent(value: number): string {
  return `${roundTo(value * 100, 2)}%`;
}
