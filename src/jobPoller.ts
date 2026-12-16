export interface AbortLike {
  aborted: boolean;
}

export interface PollerOptions {
  intervalMs?: number;
  hiddenMultiplier?: number;
  maxBackoffMs?: number;
  isVisible?: () => boolean;
  signal?: AbortLike;
  now?: () => number;
  onResult?: (value: unknown) => void;
  onError?: (error: unknown) => void;
}

export type PollFn<T> = () => Promise<T> | T;

export class JobPoller<T> {
  private running = false;
  private failures = 0;
  private nextDue = 0;
  pollCount = 0;
  lastResult: T | undefined;

  constructor(private fn: PollFn<T>, private options: PollerOptions = {}) {}

  start(now?: number): void {
    this.running = true;
    this.nextDue = now ?? this.now();
  }

  stop(): void {
    this.running = false;
  }

  isRunning(): boolean {
    return this.running && !this.options.signal?.aborted;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private intervalFor(now: number): number {
    const base = this.options.intervalMs ?? 1000;
    const backoffCap = this.options.maxBackoffMs ?? 30000;
    const exponential = base * 2 ** Math.min(this.failures, 10);
    let delay = Math.min(backoffCap, exponential);
    const visible = this.options.isVisible ? this.options.isVisible() : true;
    if (!visible) delay *= this.options.hiddenMultiplier ?? 4;
    void now;
    return delay;
  }

  nextPollAt(): number {
    return this.nextDue;
  }

  async tick(now = this.now()): Promise<boolean> {
    if (!this.isRunning()) return false;
    if (now < this.nextDue) return false;
    try {
      const value = await this.fn();
      this.lastResult = value;
      this.failures = 0;
      this.pollCount += 1;
      this.options.onResult?.(value);
    } catch (error) {
      this.failures += 1;
      this.pollCount += 1;
      this.options.onError?.(error);
    }
    this.nextDue = now + this.intervalFor(now);
    return true;
  }
}

export function adaptiveDelay(baseMs: number, failures: number, visible: boolean, hiddenMultiplier = 4, maxMs = 30000): number {
  let delay = Math.min(maxMs, baseMs * 2 ** Math.min(failures, 10));
  if (!visible) delay *= hiddenMultiplier;
  return delay;
}
