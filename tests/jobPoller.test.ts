import { describe, expect, it } from 'vitest';
import { JobPoller, adaptiveDelay } from '../src/jobPoller';

describe('job poller', () => {
  it('polls on schedule and backs off on failure', async () => {
    let calls = 0;
    const poller = new JobPoller(async () => {
      calls += 1;
      if (calls === 1) throw new Error('flaky');
      return calls;
    }, { intervalMs: 100, now: () => 0 });
    poller.start(0);
    await poller.tick(0);
    expect(poller.pollCount).toBe(1);
    expect(poller.nextPollAt()).toBe(200);
    await poller.tick(100);
    expect(poller.pollCount).toBe(1);
    await poller.tick(200);
    expect(poller.lastResult).toBe(2);
    expect(poller.nextPollAt()).toBe(300);
  });

  it('throttles while hidden and stops on abort signal', async () => {
    expect(adaptiveDelay(100, 0, false)).toBe(400);
    expect(adaptiveDelay(100, 2, true)).toBe(400);
    const signal = { aborted: false };
    const poller = new JobPoller(() => 1, { signal, isVisible: () => false, intervalMs: 100 });
    poller.start(0);
    await poller.tick(0);
    expect(poller.nextPollAt()).toBe(400);
    signal.aborted = true;
    expect(await poller.tick(10000)).toBe(false);
  });
});
