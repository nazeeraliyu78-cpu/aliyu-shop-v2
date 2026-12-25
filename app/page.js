'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [email, setEmail] = useState('');

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://' + 'js.paystack.co/v1/inline.js';
    script.async = true;
    document.body.appendChild(script);

    async function loadProducts() {
      const { data } = await supabase.from('products').select('*').eq('in_stock', true);
      if (data) setProducts(data);
    }
    loadProducts();
  }, []);

  const handlePay = (product) => {
    if (!email) {
      alert('Please enter your email address at the top first so we can send your receipt.');
      return;
    }
    if (!window.PaystackPop) {
      alert('Payment system is still loading, please tap Buy Now again in 2 seconds.');
      return;
    }
    const handler = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
      email: email,
      amount: product.price * 100,
      currency: 'NGN',
      metadata: {
        custom_fields: [{ display_name: 'Product', variable_name: 'product', value: product.name }],
      },
      callback: function (response) {
        alert('Payment successful! Reference: ' + response.reference);
      },
    });
    handler.openIframe();
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <header style={{ background: '#111', color: '#fff', padding: '20px', borderRadius: '8px' }}>
        <h1 style={{ margin: 0 }}>Aliyu Shop</h1>
        <p style={{ margin: '5px 0 15px' }}>Select any product below to pay securely</p>
        <input
          type="email"
          placeholder="Enter your email to checkout..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: '10px', width: '100%', maxWidth: '300px', borderRadius: '4px', border: 'none' }}
        />
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px', marginTop: '20px' }}>
        {products.map((item) => (
          <div key={item.id} style={{ background: '#fff', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
            {item.image_url && (
              <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }} />
            )}
            <h3 style={{ margin: '10px 0 5px' }}>{item.name}</h3>
            <p style={{ color: '#666', fontSize: '14px', margin: '0 0 8px' }}>{item.description}</p>
            <p style={{ color: '#16a34a', fontSize: '13px', fontWeight: 'bold', margin: '0 0 8px' }}>
              In Stock: {item.stock_quantity ?? 0} left
            </p>
            <p style={{ fontWeight: 'bold', fontSize: '18px' }}>₦{Number(item.price).toLocaleString()}</p>
            <button
              onClick={() => handlePay(item)}
              style={{ width: '100%', padding: '10px', background: '#0ba4db', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Buy Now
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
