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
  const [quantities, setQuantities] = useState({});
  const [processing, setProcessing] = useState(false);

  async function loadProducts() {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('in_stock', true)
      .gt('stock_quantity', 0);

    if (data) {
      setProducts(data);
      const initialQty = {};
      data.forEach((item) => {
        initialQty[item.id] = 1;
      });
      setQuantities((prev) => ({ ...initialQty, ...prev }));
    }
  }

  useEffect(() => {
    const paystackJsHost = ['js', 'paystack', 'co'].join('.');
    const script = document.createElement('script');
    script.src = `https://${paystackJsHost}/v1/inline.js`;
    script.async = true;
    document.body.appendChild(script);

    loadProducts();
  }, []);

  const updateYards = (productId, newQty, maxStock) => {
    const validQty = Math.max(1, Math.min(Number(newQty) || 1, maxStock));
    setQuantities((prev) => ({ ...prev, [productId]: validQty }));
  };

  const handlePay = (product) => {
    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address at the top first so we can send your receipt.');
      return;
    }
    if (!window.PaystackPop) {
      alert('Payment system is still loading, please tap Buy Now again in 2 seconds.');
      return;
    }

    const selectedYards = quantities[product.id] || 1;
    const pricePerYard = Number(product.price_per_yard) || 0;
    const totalAmount = pricePerYard * selectedYards;

    const handler = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
      email: email,
      amount: totalAmount * 100,
      currency: 'NGN',
      metadata: {
        custom_fields: [
          { display_name: 'Product', variable_name: 'product', value: product.name },
          { display_name: 'Yards', variable_name: 'yards', value: String(selectedYards) },
        ],
      },
      callback: function (response) {
        setProcessing(true);
        fetch('/api/verify-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reference: response.reference,
            productId: product.id,
            yards: selectedYards,
            email: email,
          }),
        })
          .then((res) => res.json())
          .then(() => {
            alert(
              `Payment successful! Receipt sent to ${email}. Reference: ${response.reference}`
            );
            loadProducts();
          })
          .catch(() => {
            alert('Payment received! Reference: ' + response.reference);
          })
          .finally(() => {
            setProcessing(false);
          });
      },
    });
    handler.openIframe();
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      <header style={{ background: '#111', color: '#fff', padding: '20px', borderRadius: '8px' }}>
        <h1 style={{ margin: 0 }}>Aliyu Shop</h1>
        <p style={{ margin: '5px 0 15px', color: '#ccc' }}>
          Select your fabric and number of yards below to pay securely
        </p>
        <input
          type="email"
          placeholder="Enter your email for payment receipt..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: '12px', width: '100%', maxWidth: '340px', borderRadius: '6px', border: 'none', fontSize: '15px' }}
        />
      </header>

      {processing && (
        <div style={{ background: '#fef9c3', color: '#854d0e', padding: '12px', borderRadius: '6px', marginTop: '15px', fontWeight: 'bold' }}>
          Confirming your order and sending email receipt...
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px', marginTop: '20px' }}>
        {products.map((item) => {
          const selectedYards = quantities[item.id] || 1;
          const pricePerYard = Number(item.price_per_yard) || 0;
          const totalPrice = pricePerYard * selectedYards;

          return (
            <div key={item.id} style={{ background: '#fff', padding: '16px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', border: '1px solid #eee' }}>
              {item.image_url && (
                <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }} />
              )}
              <h3 style={{ margin: '10px 0 4px' }}>{item.name}</h3>
              {item.description && (
                <p style={{ color: '#666', fontSize: '14px', margin: '0 0 8px' }}>{item.description}</p>
              )}
              <p style={{ color: '#16a34a', fontSize: '13px', fontWeight: 'bold', margin: '0 0 6px' }}>
                Available: {item.stock_quantity} yard(s) left
              </p>
              <p style={{ color: '#333', fontSize: '15px', margin: '0 0 12px' }}>
                Price per yard: <strong>₦{pricePerYard.toLocaleString()}</strong>
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', background: '#f8fafc', padding: '8px', borderRadius: '6px' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Yards:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => updateYards(item.id, selectedYards - 1, item.stock_quantity)}
                    style={{ width: '32px', height: '32px', borderRadius: '4px', border: '1px solid #ccc', background: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={item.stock_quantity}
                    value={selectedYards}
                    onChange={(e) => updateYards(item.id, e.target.value, item.stock_quantity)}
                    style={{ width: '48px', textAlign: 'center', fontWeight: 'bold', padding: '4px', borderRadius: '4px', border: '1px solid #ccc' }}
                  />
                  <button
                    type="button"
                    onClick={() => updateYards(item.id, selectedYards + 1, item.stock_quantity)}
                    style={{ width: '32px', height: '32px', borderRadius: '4px', border: '1px solid #ccc', background: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                onClick={() => handlePay(item)}
                disabled={processing}
                style={{ width: '100%', padding: '12px', background: '#0ba4db', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
              >
                Buy {selectedYards} Yard{selectedYards > 1 ? 's' : ''} — ₦{totalPrice.toLocaleString()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
