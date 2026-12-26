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

      const shopUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://vercel.app';
      let replyText = `Welcome to Shop The A, ${firstName}! 👋\n\nBrowse our latest Abayas and fabrics, check prices, and pay securely here:\n${shopUrl}`;

      // 2. Fetch live products & generate human-like reply for any message other than /start
      if (incomingText !== '/start') {
        const { data: products } = await supabaseAdmin
          .from('products')
          .select('name, description, price_per_yard, stock_quantity')
          .eq('in_stock', true);

        const catalogText =
          products && products.length > 0
            ? products
                .map(
                  (p) =>
                    `- ${p.name}: ₦${p.price_per_yard}/yard (${p.stock_quantity} yards left). ${p.description || ''}`
                )
                .join('\n')
            : 'No items currently in stock.';

        // Fallback reply in case AI key is missing or busy
        replyText = `Hello ${firstName}! 👋 Here is what we currently have in stock:\n\n${catalogText}\n\nTap the button below to choose your yards and order securely!`;

        if (process.env.GEMINI_API_KEY) {
          try {
            const systemPrompt = `You are a friendly, helpful Nigerian sales assistant for "Shop The A", a store selling female fabrics and Abayas.
Chat naturally like a warm human (keep replies short, polite, and conversational).
Use ONLY this live inventory to answer price and availability questions:
${catalogText}
Always encourage them to tap the button below to select their yards and pay securely on our website.`;

            const geminiHost = ['generativelanguage', 'googleapis', 'com'].join('.');
            const geminiEndpoint = `https://${geminiHost}/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

            const aiRes = await fetch(geminiEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: `${systemPrompt}\n\nCustomer (${firstName}) says: "${incomingText}"` },
                    ],
                  },
                ],
              }),
            });

            const aiData = await aiRes.json();
            const generatedReply = aiData.candidates?.[0]?.content?.parts?.[0]?.text;
            if (generatedReply) {
              replyText = generatedReply;
            } else {
              console.error('Gemini API response issue:', JSON.stringify(aiData));
            }
          } catch (aiErr) {
            console.error('Gemini fetch error:', aiErr);
          }
        }
      }

      // 3. Send reply back to Telegram
      const tgHost = ['api', 'telegram', 'org'].join('.');
      const tgUrl = `https://${tgHost}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;

      await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: replyText,
          reply_markup: {
            inline_keyboard: [[{ text: '🛍️ Open Shop The A', url: shopUrl }]],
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
