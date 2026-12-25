import { NextResponse } from 'next/server';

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
  const body = await request.json();
  const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (message && message.from) {
    const customerPhone = message.from;
    const shopUrl = process.env.NEXT_PUBLIC_SITE_URL;
    const domain = ['graph', 'facebook', 'com'].join('.');
    const url = 'https://' + domain + '/v20.0/' + process.env.WHATSAPP_PHONE_ID + '/messages';

    await fetch(url, {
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
          body: `Welcome to Shopping Apes! 👋\n\nBrowse our latest products, check prices, and order instantly here:\n${shopUrl}`,
        },
      }),
    });
  }

  return NextResponse.json({ status: 'ok' }, { status: 200 });
}
