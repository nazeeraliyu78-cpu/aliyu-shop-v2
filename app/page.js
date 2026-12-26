'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [quantities, setQuantities] = useState({});
  const [processing, setProcessing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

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
    if (!customerName.trim()) {
      alert('Please enter your full name at the top first.');
      return;
    }
    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address so we can send your receipt.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      alert('Please enter a valid phone / WhatsApp number for delivery.');
      return;
    }
    if (!address.trim()) {
      alert('Please enter your delivery address (Street, Area, City/State).');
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
      email: email.trim(),
      amount: totalAmount * 100,
      currency: 'NGN',
      metadata: {
        custom_fields: [
          { display_name: 'Customer Name', variable_name: 'customer_name', value: customerName.trim() },
          { display_name: 'Phone', variable_name: 'phone', value: phone.trim() },
          { display_name: 'Delivery Address', variable_name: 'address', value: address.trim() },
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
            email: email.trim(),
            customerName: customerName.trim(),
            phone: phone.trim(),
            address: address.trim(),
          }),
        })
          .then((res) => res.json())
          .then(() => {
            alert(`Payment successful! Receipt sent to ${email}. Reference: ${response.reference}`);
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
  const pageBg = darkMode ? '#09090b' : '#f4f4f9';
  const cardBg = darkMode ? '#18181b' : '#ffffff';
  const cardBorder = darkMode ? '#27272a' : '#eeeeee';
  const textPrimary = darkMode ? '#f4f4f5' : '#111111';
  const textSecondary = darkMode ? '#a1a1aa' : '#666666';
  const controlBg = darkMode ? '#27272a' : '#f8fafc';
  const btnBg = darkMode ? '#3f3f46' : '#ffffff';
  const btnBorder = darkMode ? '#52525b' : '#cccccc';
  const headerBg = darkMode ? '#18181b' : '#111111';
  const inputBg = darkMode ? '#27272a' : '#ffffff';

  const inputStyle = {
    padding: '12px',
    width: '100%',
    borderRadius: '6px',
    border: darkMode ? '1px solid #3f3f46' : 'none',
    backgroundColor: inputBg,
    color: textPrimary,
    fontSize: '14px',
    boxSizing: 'border-box',
  };

  const toggleBtnStyle = {
    padding: '8px 12px',
    borderRadius: '20px',
    border: '1px solid rgba(255,255,255,0.25)',
    background: darkMode ? '#f4f4f5' : '#27272a',
    color: darkMode ? '#111111' : '#ffffff',
    fontWeight: 'bold',
    fontSize: '12px',
    cursor: 'pointer',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: pageBg, color: textPrimary, transition: 'all 0.2s', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
        <header style={{ background: headerBg, color: '#fff', padding: '20px', borderRadius: '10px', border: darkMode ? '1px solid #27272a' : 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: '24px' }}>Aliyu Shop</h1>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
                style={toggleBtnStyle}
              >
                {viewMode === 'grid' ? '☰ List View' : '⊞ Grid View'}
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                style={toggleBtnStyle}
              >
                {darkMode ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>
          <p style={{ margin: '8px 0 15px', color: '#ccc', fontSize: '14px' }}>
            Enter your delivery details below, then select your fabric and yards to pay securely
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            <input type="text" placeholder="Full Name (e.g., Amina Yusuf)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={inputStyle} />
            <input type="email" placeholder="Email address (for receipt)" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
            <input type="tel" placeholder="Phone / WhatsApp (e.g., 0803...)" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
            <input type="text" placeholder="Delivery Address (Area, City, State)" value={address} onChange={(e) => setAddress(e.target.value)} style={inputStyle} />
          </div>
        </header>

        {processing && (
          <div style={{ background: darkMode ? '#422006' : '#fef9c3', color: darkMode ? '#fde047' : '#854d0e', padding: '12px', borderRadius: '6px', marginTop: '15px', fontWeight: 'bold' }}>
            Confirming your order and sending email receipt...
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(240px, 1fr))' : '1fr',
            gap: '16px',
            marginTop: '20px',
          }}
        >
          {products.map((item) => {
            const selectedYards = quantities[item.id] || 1;
            const pricePerYard = Number(item.price_per_yard) || 0;
            const totalPrice = pricePerYard * selectedYards;
            const isList = viewMode === 'list';

            return (
              <div
                key={item.id}
                style={{
                  background: cardBg,
                  padding: '16px',
                  borderRadius: '10px',
                  boxShadow: darkMode ? 'none' : '0 2px 8px rgba(0,0,0,0.08)',
                  border: `1px solid ${cardBorder}`,
                  display: isList ? 'flex' : 'block',
                  gap: isList ? '16px' : '0',
                  alignItems: isList ? 'center' : 'stretch',
                }}
              >
                {item.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.name}
                    style={{
                      width: isList ? '120px' : '100%',
                      height: isList ? '120px' : '160px',
                      objectFit: 'cover',
                      borderRadius: '6px',
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: isList ? '0 0 4px' : '10px 0 4px', color: textPrimary }}>{item.name}</h3>
                  {item.description && (
                    <p style={{ color: textSecondary, fontSize: '14px', margin: '0 0 8px' }}>{item.description}</p>
                  )}
                  <p style={{ color: '#22c55e', fontSize: '13px', fontWeight: 'bold', margin: '0 0 6px' }}>
                    Available: {item.stock_quantity} yard(s) left
                  </p>
                  <p style={{ color: textPrimary, fontSize: '15px', margin: '0 0 12px' }}>
                    Price per yard: <strong>N{pricePerYard.toLocaleString()}</strong>
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', background: controlBg, padding: '8px', borderRadius: '6px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Yards:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button type="button" onClick={() => updateYards(item.id, selectedYards - 1, item.stock_quantity)} style={{ width: '32px', height: '32px', borderRadius: '4px', border: `1px solid ${btnBorder}`, background: btnBg, color: textPrimary, fontWeight: 'bold', cursor: 'pointer' }}>-</button>
                      <input type="number" min="1" max={item.stock_quantity} value={selectedYards} onChange={(e) => updateYards(item.id, e.target.value, item.stock_quantity)} style={{ width: '48px', textAlign: 'center', fontWeight: 'bold', padding: '4px', borderRadius: '4px', border: `1px solid ${btnBorder}`, background: btnBg, color: textPrimary }} />
                      <button type="button" onClick={() => updateYards(item.id, selectedYards + 1, item.stock_quantity)} style={{ width: '32px', height: '32px', borderRadius: '4px', border: `1px solid ${btnBorder}`, background: btnBg, color: textPrimary, fontWeight: 'bold', cursor: 'pointer' }}>+</button>
                    </div>
                  </div>

                  <button onClick={() => handlePay(item)} disabled={processing} style={{ width: '100%', padding: '12px', background: '#0ba4db', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}>
                    Buy {selectedYards} Yard{selectedYards > 1 ? 's' : ''} - N{totalPrice.toLocaleString()}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
