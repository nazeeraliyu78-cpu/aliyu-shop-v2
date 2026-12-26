import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(req) {
  try {
    const {
      reference,
      productId,
      yards,
      email,
      customerName,
      phone,
      address,
    } = await req.json();

    if (!reference || !productId || !yards || !email || !customerName || !phone || !address) {
      return NextResponse.json({ error: 'Missing order or delivery details' }, { status: 400 });
    }

    // 0. Duplicate Protection: Check if this reference was already processed
    const { data: existingOrder } = await supabaseAdmin
      .from('orders')
      .select('id')
      .eq('paystack_reference', reference)
      .maybeSingle();

    if (existingOrder) {
      return NextResponse.json({ success: true, alreadyProcessed: true });
    }

    // 1. Verify payment directly with Paystack
    const paystackHost = ['api', 'paystack', 'co'].join('.');
    const paystackRes = await fetch(
      `https://${paystackHost}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );
    const paystackData = await paystackRes.json();

    if (!paystackData.status || paystackData.data.status !== 'success') {
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
    }

    // 2. Fetch product and subtract purchased yards in Supabase
    const { data: product, error: fetchError } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const qtyPurchased = Number(yards);
    const amountPaidNaira = paystackData.data.amount / 100;

    // 3. Save the order record FIRST (UNIQUE constraint blocks duplicate race conditions)
    const { error: orderInsertError } = await supabaseAdmin.from('orders').insert({
      paystack_reference: reference,
      product_id: productId,
      product_name: product.name,
      yards: qtyPurchased,
      amount_paid: amountPaidNaira,
      customer_name: customerName,
      customer_email: email,
      customer_phone: phone,
      delivery_address: address,
    });

    if (orderInsertError) {
      if (orderInsertError.code === '23505') {
        return NextResponse.json({ success: true, alreadyProcessed: true });
      }
      throw orderInsertError;
    }

    // 4. Deduct stock now that the order is safely recorded
    const newStock = Math.max(0, (product.stock_quantity || 0) - qtyPurchased);
    await supabaseAdmin
      .from('products')
      .update({
        stock_quantity: newStock,
        in_stock: newStock > 0,
      })
      .eq('id', productId);

    // 5. Send automatic receipt email via Resend
    const totalPaid = amountPaidNaira.toLocaleString();
    const resendHost = ['api', 'resend', 'com'].join('.');

    if (process.env.RESEND_API_KEY) {
      await fetch(`https://${resendHost}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Aliyu Shop <onboarding@resend.dev>',
          to: [email],
          subject: `Payment Received - Aliyu Shop (Ref: ${reference})`,
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
              <h2 style="color: #111;">Thank you for your order, ${customerName}!</h2>
              <p>We have received your payment. Here are your order and delivery details:</p>
              <ul style="line-height: 1.8;">
                <li><strong>Product:</strong> ${product.name}</li>
                <li><strong>Quantity:</strong> ${qtyPurchased} yard(s)</li>
                <li><strong>Total Paid:</strong> N${totalPaid}</li>
                <li><strong>Phone:</strong> ${phone}</li>
                <li><strong>Delivery Address:</strong> ${address}</li>
                <li><strong>Reference:</strong> ${reference}</li>
              </ul>
              <p>We will contact you shortly to arrange delivery. Thank you for shopping with us!</p>
            </div>
          `,
        }),
      });
    }

    return NextResponse.json({ success: true, newStock });
  } catch (err) {
    console.error('Order verification error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
