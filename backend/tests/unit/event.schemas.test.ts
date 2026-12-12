import { describe, it, expect } from 'vitest';
import { createEventSchema, updateEventSchema, addSeatsSchema } from '../../src/schemas/event.schemas';

const validPayload = {
  eventCode: 'CONCERT-2027',
  name: 'Summer Rock Fest',
  venue: 'Mumbai Arena',
  category: 'concert',
  startsAt: '2027-06-15T18:00:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 100,
};

describe('Event schemas', () => {
  describe('createEventSchema', () => {
    it('accepts a valid event payload', () => {
      const result = createEventSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it('rejects negative ticketPrice', () => {
      expect(
        createEventSchema.safeParse({
          ...validPayload,
          ticketPrice: -10,
        }).success,
      ).toBe(false);

      expect(
        createEventSchema.safeParse({
          ...validPayload,
          ticketPrice: -0.01,
        }).success,
      ).toBe(false);
    });

    it('rejects non-integer or negative seatsAvailable', () => {
      expect(
        createEventSchema.safeParse({
          ...validPayload,
          seatsAvailable: 10.5,
        }).success,
      ).toBe(false);

      expect(
        createEventSchema.safeParse({
          ...validPayload,
          seatsAvailable: -1,
        }).success,
      ).toBe(false);
    });

    it('rejects unknown category', () => {
      for (const category of ['concert', 'conference', 'sports', 'theatre']) {
        expect(
          createEventSchema.safeParse({
            ...validPayload,
            category,
          }).success,
        ).toBe(true);
      }

      expect(
        createEventSchema.safeParse({
          ...validPayload,
          category: 'workshop',
        }).success,
      ).toBe(false);
    });

    it('rejects invalid startsAt date string', () => {
      expect(
        createEventSchema.safeParse({
          ...validPayload,
          startsAt: 'not-a-date',
        }).success,
      ).toBe(false);

      expect(
        createEventSchema.safeParse({
          ...validPayload,
          startsAt: '2027-99-99T00:00:00.000Z',
        }).success,
      ).toBe(false);
    });
  });

  describe('updateEventSchema', () => {
    it('strips seatsAvailable so it cannot be modified directly', () => {
      const parsed = updateEventSchema.safeParse({
        name: 'Updated Name',
        seatsAvailable: 999,
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect('seatsAvailable' in parsed.data).toBe(false);
        expect(parsed.data.name).toBe('Updated Name');
      }
    });
  });

  describe('addSeatsSchema', () => {
    it('accepts positive integer seats and rejects 0, negative, and decimal', () => {
      expect(addSeatsSchema.safeParse({ seats: 10 }).success).toBe(true);
      expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: -5 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: 2.5 }).success).toBe(false);
    });
  });
});
