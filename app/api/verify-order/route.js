import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(req) {
  try {
    const { reference, items, email, customerName, phone, address } = await req.json();

    if (!reference || !items?.length || !email || !customerName || !phone || !address) {
      return NextResponse.json({ error: 'Missing order or delivery details' }, { status: 400 });
    }

    const { data: existingOrder } = await supabaseAdmin
      .from('orders')
      .select('id')
      .ilike('paystack_reference', `${reference}%`)
      .limit(1);

    if (existingOrder && existingOrder.length > 0) {
      return NextResponse.json({ success: true, alreadyProcessed: true });
    }

    const paystackHost = ['api', 'paystack', 'co'].join('.');
    const paystackRes = await fetch(
      `https://${paystackHost}/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );
    const paystackData = await paystackRes.json();

    if (!paystackData.status || paystackData.data.status !== 'success') {
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
    }

    const totalPaidNaira = paystackData.data.amount / 100;
    let expectedTotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const { data: product } = await supabaseAdmin
        .from('products')
        .select('*')
        .eq('id', item.productId)
        .single();

      if (!product) continue;

      const qty = Math.max(1, Number(item.yards) || 1);
      const color = item.color || 'Default';
      expectedTotal += (Number(product.price_per_yard) || 0) * qty;
      validatedItems.push({ product, qty, color });
    }

    if (validatedItems.length === 0 || totalPaidNaira < expectedTotal) {
      return NextResponse.json({ error: 'Payment amount mismatch' }, { status: 400 });
    }

    const summaryLines = [];

    for (let i = 0; i < validatedItems.length; i++) {
      const { product, qty, color } = validatedItems[i];
      const itemRef = validatedItems.length > 1 ? `${reference}-${i + 1}` : reference;

      await supabaseAdmin.from('orders').insert({
        paystack_reference: itemRef,
        product_id: product.id,
        product_name: product.name,
        selected_color: color,
        yards: qty,
        amount_paid: (Number(product.price_per_yard) || 0) * qty,
        customer_name: customerName,
        customer_email: email,
        customer_phone: phone,
        delivery_address: address,
        status: 'paid',
      });

      const newStock = Math.max(0, (product.stock_quantity || 0) - qty);
      await supabaseAdmin
        .from('products')
        .update({ stock_quantity: newStock, in_stock: newStock > 0 })
        .eq('id', product.id);

      summaryLines.push(`<li><strong>${product.name}</strong> (${color}) — ${qty} yard(s)</li>`);
    }

    const resendHost = ['api', 'resend', 'com'].join('.');
    if (process.env.RESEND_API_KEY) {
      await fetch(`https://${resendHost}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Shop The A <onboarding@resend.dev>',
          to: [email],
          subject: `Order Confirmed - Shop The A (Ref: ${reference})`,
          html: `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:20px;border:1px solid #eee;border-radius:8px;"><h2>Thank you, ${customerName}!</h2><p>Payment received: <strong>N${totalPaidNaira.toLocaleString()}</strong></p><ul>${summaryLines.join('')}</ul><p><strong>Phone:</strong> ${phone}<br/><strong>Address:</strong> ${address}<br/><strong>Ref:</strong> ${reference}</p></div>`,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Order verification error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
