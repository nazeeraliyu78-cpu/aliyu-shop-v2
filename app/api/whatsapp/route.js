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
      const incomingText = message.text?.body || `[${message.type || 'media'}]`;

      // 1. Save incoming customer message to Supabase
      await supabaseAdmin.from('messages').insert({
        customer_phone: customerPhone,
        customer_name: contactName,
        message_text: incomingText,
      });

      const shopUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://vercel.app';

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

      // Fallback reply in case AI key is missing or busy
      let replyText = `Welcome to Shop The A, ${contactName}! 👋\n\nHere is what we currently have available:\n${catalogText}\n\nSelect your yards and order securely here:\n${shopUrl}`;

      if (process.env.GEMINI_API_KEY) {
        try {
          const systemPrompt = `You are a friendly, helpful Nigerian sales assistant for "Shop The A", a store selling female fabrics and Abayas.
Chat naturally like a warm human (keep replies short, polite, and conversational—do not use markdown bolding like ** since WhatsApp uses single asterisks * for bold).
Use ONLY this live inventory to answer price and availability questions:
${catalogText}
Always include this storefront link so they can select their yards and pay securely: ${shopUrl}`;

          const geminiHost = ['generativelanguage', 'googleapis', 'com'].join('.');
          const geminiEndpoint = `https://${geminiHost}/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

          const aiRes = await fetch(geminiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: `${systemPrompt}\n\nCustomer (${contactName}) says: "${incomingText}"` },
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
