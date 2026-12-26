import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const message = body.message;

    if (message && message.chat?.id) {
      const chatId = message.chat.id;
      const firstName = message.from?.first_name || 'Customer';
      const username = message.from?.username ? `@${message.from.username}` : String(chatId);
      const incomingText = message.text || '[media]';

      // 1. Save incoming Telegram message to Supabase
      await supabaseAdmin.from('messages').insert({
        customer_phone: `TG: ${username}`,
        customer_name: firstName,
        message_text: incomingText,
      });

      // 2. Reply with Shop The A link + button
      const shopUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://vercel.app';
      const tgHost = ['api', 'telegram', 'org'].join('.');
      const url = `https://${tgHost}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;

      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Welcome to Shop The A, ${firstName}! 👋\n\nBrowse our latest Abayas, check prices, select your colors, and pay securely here:\n${shopUrl}`,
          reply_markup: {
            inline_keyboard: [
              [{ text: '🛍️ Open Shop The A', url: shopUrl }],
            ],
          },
        }),
      });
    }

    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (err) {
    console.error('Telegram webhook error:', err);
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  }
}
