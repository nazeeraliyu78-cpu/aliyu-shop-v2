import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(req) {
  try {
    const { reference, productId, yards, email, selectedColor, deliveryLocation, shippingFee } = await req.json();

    if (!reference || !productId || !yards || !email) {
      return NextResponse.json({ error: 'Missing order details' }, { status: 400 });
    }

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

    const { data: product, error: fetchError } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError || !product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const qtyPurchased = Number(yards);
    const newStock = Math.max(0, (product.stock_quantity || 0) - qtyPurchased);

    await supabaseAdmin
      .from('products')
      .update({
        stock_quantity: newStock,
        in_stock: newStock > 0,
      })
      .eq('id', productId);

    const totalPaid = (paystackData.data.amount / 100).toLocaleString();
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
          subject: `Payment Received - Shop The A (Ref: ${reference})`,
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
              <h2 style="color: #111;">Thank you for your order at Shop The A!</h2>
              <p>We have received your payment. Here are your order details:</p>
              <ul style="line-height: 1.8;">
                <li><strong>Product:</strong> ${product.name}</li>
                ${selectedColor ? `<li><strong>Color:</strong> ${selectedColor}</li>` : ''}
                <li><strong>Quantity:</strong> ${qtyPurchased} piece(s)</li>
                <li><strong>Delivery:</strong> ${deliveryLocation || 'Kano (Free)'} (₦${Number(shippingFee || 0).toLocaleString()})</li>
                <li><strong>Total Paid:</strong> ₦${totalPaid}</li>
                <li><strong>Reference:</strong> ${reference}</li>
              </ul>
              <p>We will process your order shortly. Thank you for shopping with us!</p>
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
