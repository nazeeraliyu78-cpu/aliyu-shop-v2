import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId');
  if (!productId) return NextResponse.json({ reviews: [] });

  const { data } = await supabaseAdmin
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(10);

  return NextResponse.json({ reviews: data || [] });
}

export async function POST(req) {
  try {
    const { productId, customerName, rating, comment } = await req.json();
    if (!productId || !customerName?.trim() || !comment?.trim()) {
      return NextResponse.json({ error: 'Name and comment required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('reviews')
      .insert({
        product_id: productId,
        customer_name: customerName.trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        comment: comment.trim(),
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ review: data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
