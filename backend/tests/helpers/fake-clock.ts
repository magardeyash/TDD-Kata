import { Clock } from '../../src/utils/clock';

/**
 * Deterministic Clock implementation for unit and integration tests.
 */
export class FakeClock implements Clock {
  private currentTime: Date;

  constructor(initialTime: Date = new Date('2026-06-01T00:00:00.000Z')) {
    this.currentTime = new Date(initialTime.getTime());
  }

  now(): Date {
    return new Date(this.currentTime.getTime());
  }

  setNow(nextTime: Date): void {
    this.currentTime = new Date(nextTime.getTime());
  }

  advanceByMs(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }
}
