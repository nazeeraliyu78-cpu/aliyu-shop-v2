'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const OUTSIDE_KANO_FEE = 3500;

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [email, setEmail] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState({});
  const [selectedColors, setSelectedColors] = useState({});
  const [activeProduct, setActiveProduct] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('kano');
  const [processing, setProcessing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [horizontalView, setHorizontalView] = useState(true);

  const shippingFee = deliveryZone === 'kano' ? 0 : OUTSIDE_KANO_FEE;

  async function loadProducts() {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('in_stock', true)
      .gt('stock_quantity', 0);

    if (data) {
      setProducts(data);
      const initialQty = {};
      const initialColors = {};
      data.forEach((item) => {
        initialQty[item.id] = 1;
        if (Array.isArray(item.colors) && item.colors.length > 0) {
          initialColors[item.id] = item.colors[0];
        }
      });
      setQuantities((prev) => ({ ...initialQty, ...prev }));
      setSelectedColors((prev) => ({ ...initialColors, ...prev }));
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

  const updateQty = (productId, newQty, maxStock) => {
    const validQty = Math.max(1, Math.min(Number(newQty) || 1, maxStock));
    setQuantities((prev) => ({ ...prev, [productId]: validQty }));
  };

  const openProductModal = (product) => {
    setActiveProduct(product);
    setActiveImage(product.image_url || '');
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

    const selectedQty = quantities[product.id] || 1;
    const pricePerItem = Number(product.price_per_yard) || 0;
    const totalAmount = pricePerItem * selectedQty + shippingFee;
    const chosenColor = selectedColors[product.id] || '';
    const locationLabel = deliveryZone === 'kano' ? 'Within Kano (Free Shipping)' : 'Outside Kano (Nationwide)';

    const handler = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
      email: email,
      amount: totalAmount * 100,
      currency: 'NGN',
      metadata: {
        custom_fields: [
          { display_name: 'Product', variable_name: 'product', value: product.name },
          { display_name: 'Color', variable_name: 'color', value: chosenColor || 'Standard' },
          { display_name: 'Quantity', variable_name: 'quantity', value: String(selectedQty) },
          { display_name: 'Delivery', variable_name: 'delivery', value: locationLabel },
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
            yards: selectedQty,
            email: email,
            selectedColor: chosenColor,
            deliveryLocation: locationLabel,
            shippingFee: shippingFee,
          }),
        })
          .then((res) => res.json())
          .then(() => {
            alert(`Payment successful! Receipt sent to ${email}. Reference: ${response.reference}`);
            setActiveProduct(null);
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
                STA
              </span>
              <h1 style={{ margin: 0, fontSize: '19px', fontWeight: '800', letterSpacing: '-0.4px' }}>
                Shop The A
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
              placeholder="Search Abayas, Kimonos, Veils..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: textPrimary, fontSize: '14px' }}
            />
            <span style={{ background: darkMode ? '#fb7701' : '#111111', color: '#fff', borderRadius: '999px', padding: '6px 14px', fontSize: '13px', fontWeight: 'bold' }}>
              🔍
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="email"
              placeholder="📧 Enter email for receipt..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                flex: '1 1 180px',
                padding: '8px 10px',
                borderRadius: '8px',
                border: `1px solid ${btnBorder}`,
                backgroundColor: controlBg,
                color: textPrimary,
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />

            <select
              value={deliveryZone}
              onChange={(e) => setDeliveryZone(e.target.value)}
              style={{
                flex: '1 1 170px',
                padding: '8px 10px',
                borderRadius: '8px',
                border: `1px solid ${deliveryZone === 'kano' ? '#22c55e' : '#fb7701'}`,
                backgroundColor: controlBg,
                color: textPrimary,
                fontSize: '12px',
                fontWeight: '700',
              }}
            >
              <option value="kano">🚚 Within Kano — FREE</option>
              <option value="outside">✈️ Outside Kano — +₦{OUTSIDE_KANO_FEE.toLocaleString()}</option>
            </select>
          </div>
        </div>
      </div>

      <div style={{ backgroundColor: promoBg, color: promoText, padding: '7px 12px', fontSize: '12px', fontWeight: '600', borderBottom: `1px solid ${cardBorder}` }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: '8px' }}>
          <span>{deliveryZone === 'kano' ? '🎉 FREE Delivery in Kano' : `📦 Nationwide Shipping: ₦${OUTSIDE_KANO_FEE.toLocaleString()}`}</span>
          <span>✓ Tap any item to view colors</span>
        </div>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '10px' }}>
        {processing && (
          <div style={{ background: darkMode ? '#422006' : '#fef9c3', color: darkMode ? '#fde047' : '#854d0e', padding: '12px', borderRadius: '8px', marginBottom: '12px', fontWeight: 'bold', fontSize: '13px' }}>
            Confirming your order and sending email receipt...
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: horizontalView ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: horizontalView ? '8px' : '14px' }}>
          {filteredProducts.map((item) => {
            const selectedQty = quantities[item.id] || 1;
            const pricePerItem = Number(item.price_per_yard) || 0;
            const totalPrice = pricePerItem * selectedQty + shippingFee;
            const isLowStock = item.stock_quantity <= 10;
            const hasColors = Array.isArray(item.colors) && item.colors.length > 0;

            return (
              <div key={item.id} style={{ background: cardBg, borderRadius: '8px', overflow: 'hidden', border: `1px solid ${cardBorder}`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div onClick={() => openProductModal(item)} style={{ cursor: 'pointer' }}>
                  {item.image_url && (
                    <div style={{ position: 'relative', width: '100%', height: horizontalView ? '170px' : '240px', backgroundColor: controlBg }}>
                      <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      <span style={{ position: 'absolute', bottom: '6px', left: '6px', background: 'rgba(0,0,0,0.72)', color: '#fff', fontSize: '10px', fontWeight: '700', padding: '2px 6px', borderRadius: '4px' }}>
                        {item.stock_quantity} left
                      </span>
                      {hasColors && (
                        <span style={{ position: 'absolute', top: '6px', right: '6px', background: '#fb7701', color: '#fff', fontSize: '10px', fontWeight: '800', padding: '2px 6px', borderRadius: '999px' }}>
                          🎨 {item.colors.length} Colors
                        </span>
                      )}
                    </div>
                  )}

                  <div style={{ padding: horizontalView ? '8px' : '14px' }}>
                    <h3 style={{ margin: '0 0 4px', color: textPrimary, fontSize: horizontalView ? '13px' : '17px', fontWeight: '600', whiteSpace: horizontalView ? 'nowrap' : 'normal', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '4px' }}>
                      <span style={{ color: textPrimary, fontSize: horizontalView ? '16px' : '20px', fontWeight: '900' }}>
                        ₦{pricePerItem.toLocaleString()}
                      </span>
                      <span style={{ color: textSecondary, fontSize: '11px' }}>/ 1</span>
                    </div>
                    <span style={{ color: '#fb7701', fontSize: '11px', fontWeight: '800' }}>
                      {isLowStock ? `🔥 ONLY ${item.stock_quantity} LEFT` : `✓ In Stock (${item.stock_quantity})`}
                    </span>
                  </div>
                </div>

                <div style={{ padding: horizontalView ? '0 8px 8px' : '0 14px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', background: controlBg, padding: horizontalView ? '4px 6px' : '6px 10px', borderRadius: '6px' }}>
                    <span style={{ fontSize: horizontalView ? '11px' : '13px', fontWeight: '700' }}>Qty:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button type="button" onClick={() => updateQty(item.id, selectedQty - 1, item.stock_quantity)} style={{ width: horizontalView ? '24px' : '30px', height: horizontalView ? '24px' : '30px', borderRadius: '4px', border: `1px solid ${btnBorder}`, background: btnBg, color: textPrimary, fontWeight: 'bold', cursor: 'pointer' }}>-</button>
                      <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 'bold', fontSize: '13px' }}>{selectedQty}</span>
                      <button type="button" onClick={() => updateQty(item.id, selectedQty + 1, item.stock_quantity)} style={{ width: horizontalView ? '24px' : '30px', height: horizontalView ? '24px' : '30px', borderRadius: '4px', border: `1px solid ${btnBorder}`, background: btnBg, color: textPrimary, fontWeight: 'bold', cursor: 'pointer' }}>+</button>
                    </div>
                  </div>

                  <button onClick={() => handlePay(item)} disabled={processing} style={{ width: '100%', padding: horizontalView ? '8px 6px' : '12px', background: '#fb7701', color: '#fff', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '800', fontSize: horizontalView ? '12px' : '15px' }}>
                    Buy — ₦{totalPrice.toLocaleString()}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeProduct && (
        <div onClick={() => setActiveProduct(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '14px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: cardBg, color: textPrimary, width: '100%', maxWidth: '460px', borderRadius: '14px', overflow: 'hidden', maxHeight: '90vh', overflowY: 'auto', border: `1px solid ${cardBorder}` }}>
            <div style={{ position: 'relative', height: '270px', background: controlBg }}>
              <img src={activeImage || activeProduct.image_url} alt={activeProduct.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button onClick={() => setActiveProduct(null)} style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(0,0,0,0.7)', color: '#fff', border: 'none', borderRadius: '50%', width: '32px', height: '32px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '16px' }}>
              {/* Extra Images Thumbnails */}
              {Array.isArray(activeProduct.extra_images) && activeProduct.extra_images.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '12px' }}>
                  {[activeProduct.image_url, ...activeProduct.extra_images].filter(Boolean).map((imgUrl, idx) => (
                    <img key={idx} src={imgUrl} onClick={() => setActiveImage(imgUrl)} style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', border: activeImage === imgUrl ? '2px solid #fb7701' : `1px solid ${btnBorder}` }} />
                  ))}
                </div>
              )}

              <h2 style={{ margin: '0 0 6px', fontSize: '19px', fontWeight: '800' }}>{activeProduct.name}</h2>
              <p style={{ margin: '0 0 10px', color: textSecondary, fontSize: '13px' }}>{activeProduct.description}</p>
              <div style={{ fontSize: '22px', fontWeight: '900', marginBottom: '12px' }}>
                ₦{Number(activeProduct.price_per_yard).toLocaleString()} <span style={{ fontSize: '12px', color: textSecondary, fontWeight: 'normal' }}>/ 1</span>
              </div>

              {/* Color Swatch Selector */}
              {Array.isArray(activeProduct.colors) && activeProduct.colors.length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', marginBottom: '6px' }}>
                    Select Color: <span style={{ color: '#fb7701' }}>{selectedColors[activeProduct.id]}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {activeProduct.colors.map((color) => {
                      const isSelected = selectedColors[activeProduct.id] === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColors((prev) => ({ ...prev, [activeProduct.id]: color }))}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '999px',
                            border: isSelected ? '2px solid #fb7701' : `1px solid ${btnBorder}`,
                            background: isSelected ? '#fb7701' : controlBg,
                            color: isSelected ? '#fff' : textPrimary,
                            fontSize: '12px',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ background: controlBg, padding: '10px', borderRadius: '8px', fontSize: '12px', marginBottom: '14px' }}>
                <div><strong>Delivery:</strong> {deliveryZone === 'kano' ? 'Within Kano (FREE)' : `Outside Kano (+₦${OUTSIDE_KANO_FEE.toLocaleString()})`}</div>
                <div><strong>Quantity:</strong> {quantities[activeProduct.id] || 1}</div>
              </div>

              <button onClick={() => handlePay(activeProduct)} disabled={processing} style={{ width: '100%', padding: '13px', background: '#fb7701', color: '#fff', border: 'none', borderRadius: '999px', fontWeight: '800', fontSize: '15px', cursor: 'pointer' }}>
                Pay Now — ₦{(Number(activeProduct.price_per_yard) * (quantities[activeProduct.id] || 1) + shippingFee).toLocaleString()}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

