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
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState({});
  const [processing, setProcessing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [horizontalView, setHorizontalView] = useState(true);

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

  const filteredProducts = products.filter(
    (item) =>
      item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pageBg = darkMode ? '#09090b' : '#f5f5f5';
  const cardBg = darkMode ? '#18181b' : '#ffffff';
  const cardBorder = darkMode ? '#27272a' : '#ebebeb';
  const textPrimary = darkMode ? '#f4f4f5' : '#111111';
  const textSecondary = darkMode ? '#a1a1aa' : '#666666';
  const controlBg = darkMode ? '#27272a' : '#f7f7f7';
  const btnBg = darkMode ? '#3f3f46' : '#ffffff';
  const btnBorder = darkMode ? '#52525b' : '#d4d4d8';
  const headerBg = darkMode ? '#18181b' : '#ffffff';
  const inputBg = darkMode ? '#27272a' : '#ffffff';
  const promoBg = darkMode ? '#052e16' : '#f0fdf4';
  const promoText = darkMode ? '#4ade80' : '#15803d';
  return (
    <div style={{ minHeight: '100vh', backgroundColor: pageBg, color: textPrimary, transition: 'all 0.2s', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 20, backgroundColor: headerBg, borderBottom: `1px solid ${cardBorder}`, padding: '10px 12px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ background: '#fb7701', color: '#fff', fontWeight: '900', padding: '4px 8px', borderRadius: '6px', fontSize: '14px', letterSpacing: '-0.5px' }}>
                SA
              </span>
              <h1 style={{ margin: 0, fontSize: '19px', fontWeight: '800', letterSpacing: '-0.4px' }}>
                Shopping Apes
              </h1>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setHorizontalView((prev) => !prev)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '20px',
                  border: `1px solid ${btnBorder}`,
                  background: controlBg,
                  color: textPrimary,
                  fontWeight: '700',
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {horizontalView ? '▤ Vertical' : '⊞ Horizontal'}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '20px',
                  border: `1px solid ${btnBorder}`,
                  background: darkMode ? '#f4f4f5' : '#18181b',
                  color: darkMode ? '#111111' : '#ffffff',
                  fontWeight: '700',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                {darkMode ? '☀️ Light' : '🌙 Dark'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', border: `2px solid ${darkMode ? '#fb7701' : '#111111'}`, borderRadius: '999px', padding: '2px 2px 2px 14px', backgroundColor: inputBg, marginBottom: '8px' }}>
            <input
              type="text"
              placeholder="Search fabrics (e.g. Mash, Lace, Silk)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: textPrimary,
                fontSize: '14px',
              }}
            />
            <span style={{ background: darkMode ? '#fb7701' : '#111111', color: '#fff', borderRadius: '999px', padding: '6px 14px', fontSize: '13px', fontWeight: 'bold' }}>
              🔍
            </span>
          </div>

          <input
            type="email"
            placeholder="📧 Enter email for instant payment receipt..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: '8px 12px',
              width: '100%',
              borderRadius: '8px',
              border: `1px solid ${btnBorder}`,
              backgroundColor: controlBg,
              color: textPrimary,
              fontSize: '13px',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      <div style={{ backgroundColor: promoBg, color: promoText, padding: '7px 12px', fontSize: '12px', fontWeight: '600', borderBottom: `1px solid ${cardBorder}` }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: '8px' }}>
          <span>✓ Cut to exact yards</span>
          <span>✓ Secure Paystack checkout</span>
          <span>✓ Instant email receipt</span>
        </div>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '10px' }}>
        {processing && (
          <div style={{ background: darkMode ? '#422006' : '#fef9c3', color: darkMode ? '#fde047' : '#854d0e', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontWeight: 'bold', fontSize: '13px' }}>
            Confirming your order and sending email receipt...
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: horizontalView ? 'repeat(2, minmax(0, 1fr))' : '1fr',
            gap: horizontalView ? '8px' : '14px',
          }}
        >
          {filteredProducts.map((item) => {
            const selectedYards = quantities[item.id] || 1;
            const pricePerYard = Number(item.price_per_yard) || 0;
            const totalPrice = pricePerYard * selectedYards;
            const isLowStock = item.stock_quantity <= 10;

            return (
              <div
                key={item.id}
                style={{
                  background: cardBg,
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: `1px solid ${cardBorder}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  {item.image_url && (
                    <div style={{ position: 'relative', width: '100%', height: horizontalView ? '170px' : '240px', backgroundColor: controlBg }}>
                      <img
                        src={item.image_url}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '6px',
                          left: '6px',
                          background: 'rgba(0,0,0,0.72)',
                          color: '#fff',
                          fontSize: '10px',
                          fontWeight: '700',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        {item.stock_quantity} yds left
                      </span>
                    </div>
                  )}

                  <div style={{ padding: horizontalView ? '8px' : '14px' }}>
                    <h3
                      style={{
                        margin: '0 0 4px',
                        color: textPrimary,
                        fontSize: horizontalView ? '13px' : '17px',
                        fontWeight: '600',
                        whiteSpace: horizontalView ? 'nowrap' : 'normal',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.name}
                    </h3>

                    {item.description && (
                      <p
                        style={{
                          color: textSecondary,
                          fontSize: horizontalView ? '11px' : '13px',
                          margin: '0 0 6px',
                          whiteSpace: horizontalView ? 'nowrap' : 'normal',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ color: textPrimary, fontSize: horizontalView ? '16px' : '20px', fontWeight: '900' }}>
                        ₦{pricePerYard.toLocaleString()}
                      </span>
                      <span style={{ color: textSecondary, fontSize: '11px' }}>/ yard</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                      <span style={{ color: '#fb7701', fontSize: '11px', fontWeight: '800' }}>
                        {isLowStock ? `🔥 ONLY ${item.stock_quantity} LEFT` : `✓ In Stock (${item.stock_quantity} yds)`}
                      </span>
                      <span style={{ background: '#7c3aed', color: '#fff', fontSize: '9px', fontWeight: '700', padding: '1px 5px', borderRadius: '3px' }}>
                        Top Fabric
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ padding: horizontalView ? '0 8px 8px' : '0 14px 14px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px',
                      background: controlBg,
                      padding: horizontalView ? '4px 6px' : '6px 10px',
                      borderRadius: '6px',
                    }}
                  >
                    <span style={{ fontSize: horizontalView ? '11px' : '13px', fontWeight: '700' }}>Yards:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => updateYards(item.id, selectedYards - 1, item.stock_quantity)}
                        style={{
                          width: horizontalView ? '24px' : '30px',
                          height: horizontalView ? '24px' : '30px',
                          borderRadius: '4px',
                          border: `1px solid ${btnBorder}`,
                          background: btnBg,
                          color: textPrimary,
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.stock_quantity}
                        value={selectedYards}
                        onChange={(e) => updateYards(item.id, e.target.value, item.stock_quantity)}
                        style={{
                          width: horizontalView ? '32px' : '44px',
                          textAlign: 'center',
                          fontWeight: 'bold',
                          fontSize: horizontalView ? '12px' : '14px',
                          padding: '2px',
                          borderRadius: '4px',
                          border: `1px solid ${btnBorder}`,
                          background: btnBg,
                          color: textPrimary,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => updateYards(item.id, selectedYards + 1, item.stock_quantity)}
                        style={{
                          width: horizontalView ? '24px' : '30px',
                          height: horizontalView ? '24px' : '30px',
                          borderRadius: '4px',
                          border: `1px solid ${btnBorder}`,
                          background: btnBg,
                          color: textPrimary,
                          fontWeight: 'bold',
                          cursor: 'pointer',
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => handlePay(item)}
                    disabled={processing}
                    style={{
                      width: '100%',
                      padding: horizontalView ? '8px 6px' : '12px',
                      background: '#fb7701',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '999px',
                      cursor: 'pointer',
                      fontWeight: '800',
                      fontSize: horizontalView ? '12px' : '15px',
                    }}
                  >
                    Buy {selectedYards}yd — ₦{totalPrice.toLocaleString()}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: textSecondary }}>
            No fabrics found matching "{searchQuery}".
          </div>
        )}
      </div>
    </div>
  );
}
