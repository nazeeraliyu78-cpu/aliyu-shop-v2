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
      const rawFirstName = message.from?.first_name || 'Customer';
      const username = message.from?.username ? `@${message.from.username}` : String(chatId);
      const incomingText = (message.text || '[media]').trim();

      // 1. Save incoming Telegram message to Supabase
      await supabaseAdmin.from('messages').insert({
        customer_phone: `TG: ${username}`,
        customer_name: rawFirstName,
        message_text: incomingText,
      });

      const shopUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://aliyu-shop-v2.vercel.app';

      // Exact welcome message (without ", Shop!")
      const welcomeMessage = `Welcome to Shop The A! 👋\n\nBrowse our latest Abayas, check prices, select your colors, and pay securely here:\n${shopUrl}`;
      let replyText = welcomeMessage;

      // Check if message is /start or a simple greeting
      const isGreeting = /^(\/start|hi|hello|hey|salam|as-salamu alaykum|good morning|good afternoon|good evening)[!.,?]*$/i.test(incomingText);

      if (!isGreeting) {
        // 2. Fetch live products from Supabase for AI answers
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

        if (process.env.GEMINI_API_KEY) {
          const systemPrompt = `You are a warm, helpful human assistant for "Shop The A" in Nigeria (a store selling female fabrics and Abayas).
Never address the user as "Shop" or say "Hello Shop!".
Follow these rules:
1. If the user asks about fabrics, Abayas, prices, or availability, answer accurately using ONLY this live inventory:
${catalogText}
Remind them they can tap the button below to select their yards and pay securely.
2. If the user asks anything unrelated to shopping (casual chat, general questions, advice, etc.), reply naturally, politely, and conversationally like a real human without forcing sales pitches.
Keep replies short, warm, and natural.`;

          const geminiHost = ['generativelanguage', 'googleapis', 'com'].join('.');
          const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash'];

          for (const modelName of modelsToTry) {
            try {
              const geminiEndpoint = `https://${geminiHost}/v1beta/models/${modelName}:generateContent?key=${process.env.GEMINI_API_KEY}`;
              const aiRes = await fetch(geminiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        { text: `${systemPrompt}\n\nCustomer says: "${incomingText}"` },
                      ],
                    },
                  ],
                }),
              });

              const aiData = await aiRes.json();
              const generatedReply = aiData.candidates?.[0]?.content?.parts?.[0]?.text;
              if (generatedReply) {
                replyText = generatedReply;
                break;
              }
              console.error(`Gemini (${modelName}) issue:`, JSON.stringify(aiData));
            } catch (aiErr) {
              console.error(`Gemini (${modelName}) fetch error:`, aiErr);
            }
          }
        }
      }

      // 3. Send reply back to Telegram with the Open Shop button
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
