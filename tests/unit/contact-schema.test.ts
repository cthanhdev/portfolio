import { describe, expect, it } from 'vitest';
import {
  CONTACT_TOPICS,
  contactSchema,
  contactTopicValues,
  validateContactPayload,
} from '@lib/validation/contact';

describe('contactSchema & validateContactPayload', () => {
  const validPayload = {
    topic: 'hiring' as const,
    name: 'Alex Nguyen',
    email: 'alex.nguyen@example.com',
    subject: 'Backend Engineer Architecture Inquiry',
    message:
      'Hello Thanh, we would love to discuss your Spring Boot and Kafka pipeline experience.',
    honeypot: '',
  };

  it('accepts a valid payload across all allowed topics and trims whitespace', () => {
    for (const topic of contactTopicValues) {
      const result = validateContactPayload({
        ...validPayload,
        topic,
        name: '  Alex Nguyen  ',
        email: '  alex.nguyen@example.com  ',
        subject: '  System Architecture Walkthrough  ',
      });

      expect(result.success).toBe(true);
      expect(result.fieldErrors).toEqual({});
      expect(result.data).toEqual({
        topic,
        name: 'Alex Nguyen',
        email: 'alex.nguyen@example.com',
        subject: 'System Architecture Walkthrough',
        message: validPayload.message,
        honeypot: '',
      });
    }

    expect(CONTACT_TOPICS.map((t) => t.value)).toEqual([...contactTopicValues]);
  });

  it('defaults omitted honeypot to an empty string', () => {
    const { honeypot: _omitted, ...withoutHoneypot } = validPayload;
    const parsed = contactSchema.safeParse(withoutHoneypot);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.honeypot).toBe('');
    }
  });

  it('rejects missing or empty required fields with fieldErrors', () => {
    const result = validateContactPayload({
      topic: 'invalid-topic',
      name: '',
      email: '',
      subject: '',
      message: '',
    });

    expect(result.success).toBe(false);
    expect(result.fieldErrors.topic).toBeDefined();
    expect(result.fieldErrors.name).toBeDefined();
    expect(result.fieldErrors.email).toBeDefined();
    expect(result.fieldErrors.subject).toBeDefined();
    expect(result.fieldErrors.message).toBeDefined();
  });

  it('rejects fields below minimum or above maximum length limits', () => {
    const tooShort = validateContactPayload({
      ...validPayload,
      name: 'A',
      subject: 'Hi!',
      message: 'Too short msg',
    });

    expect(tooShort.success).toBe(false);
    expect(tooShort.fieldErrors.name).toContain('at least 2');
    expect(tooShort.fieldErrors.subject).toContain('at least 4');
    expect(tooShort.fieldErrors.message).toContain('at least 15');

    const tooLong = validateContactPayload({
      ...validPayload,
      name: 'N'.repeat(81),
      subject: 'S'.repeat(141),
      message: 'M'.repeat(2001),
    });

    expect(tooLong.success).toBe(false);
    expect(tooLong.fieldErrors.name).toContain('80');
    expect(tooLong.fieldErrors.subject).toContain('140');
    expect(tooLong.fieldErrors.message).toContain('2000');
  });

  it('rejects malformed email addresses', () => {
    for (const badEmail of ['not-an-email', 'missing-domain@', '@no-local.com', 'a b@c.com']) {
      const result = validateContactPayload({
        ...validPayload,
        email: badEmail,
      });

      expect(result.success).toBe(false);
      expect(result.fieldErrors.email).toBe('Please provide a valid email address.');
    }
  });

  it('rejects honeypot spam payloads when honeypot is non-empty', () => {
    const result = validateContactPayload({
      ...validPayload,
      honeypot: 'https://spam-bot.example.invalid',
    });

    expect(result.success).toBe(false);
    expect(result.fieldErrors.honeypot).toBe('Automated submission rejected.');
  });
});
