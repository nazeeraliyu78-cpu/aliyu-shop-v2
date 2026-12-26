import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return new Response('Forbidden', { status: 403 });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const value = body.entry?.[0]?.changes?.[0]?.value;
    const message = value?.messages?.[0];
    const contactName = value?.contacts?.[0]?.profile?.name || 'Customer';

    if (message && message.from) {
      const customerPhone = message.from;
      const incomingText = (message.text?.body || `[${message.type || 'media'}]`).trim();

      // 1. Save incoming customer message to Supabase
      await supabaseAdmin.from('messages').insert({
        customer_phone: customerPhone,
        customer_name: contactName,
        message_text: incomingText,
      });

      const shopUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://aliyu-shop-v2.vercel.app';

      // Exact welcome message (without ", Shop!")
      const welcomeMessage = `Welcome to Shop The A! 👋\n\nBrowse our latest Abayas, check prices, select your colors, and pay securely here:\n${shopUrl}`;
      let replyText = welcomeMessage;

      // Check if message is a simple greeting
      const isGreeting = /^(hi|hello|hey|salam|as-salamu alaykum|good morning|good afternoon|good evening)[!.,?]*$/i.test(incomingText);

      if (!isGreeting) {
        // 2. Fetch live inventory from Supabase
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
Do not use double asterisks (**) for bold since WhatsApp uses single asterisks (*) for bold.
Follow these rules:
1. If the user asks about fabrics, Abayas, prices, or availability, answer accurately using ONLY this live inventory:
${catalogText}
Include the storefront link (${shopUrl}) so they can select their yards and pay securely.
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

      // 3. Send reply back to WhatsApp
      const domain = ['graph', 'facebook', 'com'].join('.');
      const waUrl = 'https://' + domain + '/v20.0/' + process.env.WHATSAPP_PHONE_ID + '/messages';

      await fetch(waUrl, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + process.env.WHATSAPP_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: customerPhone,
          type: 'text',
          text: {
            body: replyText,
          },
        }),
      });
    }

    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  }
}
