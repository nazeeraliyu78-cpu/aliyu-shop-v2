import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const contact = (searchParams.get('contact') || '').trim();
  if (!contact) return NextResponse.json({ orders: [] });

  const { data } = await supabaseAdmin
    .from('orders')
    .select('id, product_name, selected_color, yards, amount_paid, status, created_at, paystack_reference')
    .or(`customer_email.ilike.${contact},customer_phone.ilike.%${contact}%`)
    .order('created_at', { ascending: false })
    .limit(20);

  return NextResponse.json({ orders: data || [] });
}

