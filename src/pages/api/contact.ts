import crypto from 'node:crypto';
import type { APIRoute } from 'astro';
import { PROFILE } from '@data/profile';
import { validateContactPayload } from '@lib/validation/contact';

export const prerender = false;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 8;
const ipRequestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = ipRequestLog.get(ip) ?? [];
  const recent = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestLog.set(ip, recent);
    return true;
  }

  recent.push(now);
  ipRequestLog.set(ip, recent);
  return false;
}

function resolveClientIp(request: Request, clientAddress?: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return clientAddress || '127.0.0.1';
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = resolveClientIp(request, clientAddress);
  if (isRateLimited(ip)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Rate limit exceeded. Please wait 60 seconds before transmitting another payload.',
        fieldErrors: {},
      }),
      {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Malformed JSON payload.',
        fieldErrors: {},
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  const validation = validateContactPayload(rawBody);
  if (!validation.success || !validation.data) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Validation failed. Please review the highlighted fields.',
        fieldErrors: validation.fieldErrors,
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  const payload = validation.data;
  const dispatchId = `msg_${crypto.randomBytes(6).toString('hex')}`;
  const timestamp = new Date().toISOString();
  const resendKey = process.env.RESEND_API_KEY;

  if (resendKey) {
    const toEmail = process.env.CONTACT_TO_EMAIL || PROFILE.contact.email;
    const fromEmail =
      process.env.CONTACT_FROM_EMAIL || 'Portfolio Terminal <onboarding@resend.dev>';

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: payload.email,
          subject: `[cthanhdev][${payload.topic.toUpperCase()}] ${payload.subject}`,
          text: [
            `Dispatch ID: ${dispatchId}`,
            `Timestamp: ${timestamp}`,
            `Topic: ${payload.topic}`,
            `Sender: ${payload.name} <${payload.email}>`,
            '',
            payload.message,
          ].join('\n'),
        }),
      });

      if (!resendRes.ok) {
        const errText = await resendRes.text();
        console.error('[contact-api] Resend relay failed:', resendRes.status, errText);
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Mail relay service rejected the dispatch. Please email directly.',
            fieldErrors: {},
          }),
          {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
    } catch (error) {
      console.error('[contact-api] Resend network exception:', error);
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Unable to reach mail relay service. Please email directly.',
          fieldErrors: {},
        }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
  } else {
    console.info('[contact-api] Structured local dispatch:', {
      dispatchId,
      timestamp,
      topic: payload.topic,
      name: payload.name,
      email: payload.email,
      subject: payload.subject,
      messageLength: payload.message.length,
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      dispatchId,
      timestamp,
      mode: resendKey ? 'resend' : 'local-relay',
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    },
  );
};
