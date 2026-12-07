import { z } from 'zod';

export const CONTACT_TOPICS = [
  { value: 'hiring', label: 'Backend / Data Engineering Role' },
  { value: 'walkthrough', label: 'Architecture / NDA Technical Walkthrough' },
  { value: 'consulting', label: 'System Design & Data Pipeline Consulting' },
  { value: 'hello', label: 'General Technical Discussion' },
] as const;

export const contactTopicValues = ['hiring', 'walkthrough', 'consulting', 'hello'] as const;

export type ContactTopic = (typeof contactTopicValues)[number];

export const contactSchema = z.object({
  topic: z.enum(contactTopicValues, {
    errorMap: () => ({ message: 'Please select a valid inquiry topic.' }),
  }),
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name must not exceed 80 characters.'),
  email: z
    .string({ required_error: 'Email address is required.' })
    .trim()
    .email('Please provide a valid email address.'),
  subject: z
    .string({ required_error: 'Subject is required.' })
    .trim()
    .min(4, 'Subject must be at least 4 characters.')
    .max(140, 'Subject must not exceed 140 characters.'),
  message: z
    .string({ required_error: 'Message payload is required.' })
    .trim()
    .min(15, 'Message must be at least 15 characters so there is enough context.')
    .max(2000, 'Message must not exceed 2000 characters.'),
  honeypot: z
    .string()
    .max(0, 'Automated submission rejected.')
    .optional()
    .default(''),
});

export type ContactFormInput = z.input<typeof contactSchema>;
export type ContactFormData = z.output<typeof contactSchema>;

export interface ContactValidationResult {
  success: boolean;
  data?: ContactFormData;
  fieldErrors: Partial<Record<keyof ContactFormData, string>>;
}

export function validateContactPayload(payload: unknown): ContactValidationResult {
  const parsed = contactSchema.safeParse(payload);
  if (parsed.success) {
    return {
      success: true,
      data: parsed.data,
      fieldErrors: {},
    };
  }

  const flattened = parsed.error.flatten().fieldErrors;
  const fieldErrors: Partial<Record<keyof ContactFormData, string>> = {};
  for (const key of Object.keys(flattened) as Array<keyof ContactFormData>) {
    const firstMsg = flattened[key]?.[0];
    if (firstMsg) {
      fieldErrors[key] = firstMsg;
    }
  }

  return {
    success: false,
    fieldErrors,
    };
}
