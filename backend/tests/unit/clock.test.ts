import { describe, it, expect } from 'vitest';
import { SystemClock } from '../../src/utils/clock';
import { FakeClock } from '../helpers/fake-clock';

describe('Clock', () => {
  it('SystemClock returns the current time', () => {
    const clock = new SystemClock();
    const before = Date.now();
    const now = clock.now();
    const after = Date.now();

    expect(now).toBeInstanceOf(Date);
    expect(now.getTime()).toBeGreaterThanOrEqual(before);
    expect(now.getTime()).toBeLessThanOrEqual(after);
  });

  it('FakeClock returns the configured time and supports setNow', () => {
    const initial = new Date('2026-06-01T10:00:00.000Z');
    const clock = new FakeClock(initial);

    expect(clock.now().toISOString()).toBe('2026-06-01T10:00:00.000Z');

    const updated = new Date('2026-06-02T12:30:00.000Z');
    clock.setNow(updated);

    expect(clock.now().toISOString()).toBe('2026-06-02T12:30:00.000Z');
  });

  it('FakeClock supports advancing time by milliseconds', () => {
    const clock = new FakeClock(new Date('2026-06-01T10:00:00.000Z'));

    clock.advanceByMs(5 * 60 * 1000);

    expect(clock.now().toISOString()).toBe('2026-06-01T10:05:00.000Z');
  });
});
