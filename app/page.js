'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import YouDrawer from './components/YouDrawer';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [youOpen, setYouOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [processing, setProcessing] = useState(false);
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', address: '' });

  async function loadProducts() {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('in_stock', true)
      .gt('stock_quantity', 0);
    if (data) setProducts(data);
  }

  useEffect(() => {
    const saved = localStorage.getItem('shop_the_a_profile');
    if (saved) {
      try { setProfile(JSON.parse(saved)); } catch {}
    }
    loadProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem('shop_the_a_profile', JSON.stringify(profile));
  }, [profile]);

  const handleAddToCart = (product, color, yards) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === product.id && c.color === color);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx].yards = Math.min(product.stock_quantity, copy[idx].yards + yards);
        return copy;
      }
      return [...prev, { productId: product.id, name: product.name, image_url: product.image_url, pricePerYard: Number(product.price_per_yard) || 0, color, yards }];
    });
    setSelectedProduct(null);
    setCartOpen(true);
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.pricePerYard * c.yards, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.yards, 0);

  const handleCheckout = () => {
    if (!profile.name.trim() || !profile.email.includes('@') || profile.phone.trim().length < 7 || !profile.address.trim()) {
      alert('Please complete your Name, Email, Phone/WhatsApp, and Delivery Address.');
      return;
    }
    if (!window.PaystackPop) {
      alert('Payment system loading, please tap Pay again in 2 seconds.');
      return;
    }
    const handler = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
      email: profile.email.trim(),
      amount: cartTotal * 100,
      currency: 'NGN',
      callback: function (response) {
        setProcessing(true);
        fetch('/api/verify-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reference: response.reference,
            items: cart,
            email: profile.email.trim(),
            customerName: profile.name.trim(),
            phone: profile.phone.trim(),
            address: profile.address.trim(),
          }),
        })
          .then(async (r) => {
            const data = await r.json();
            if (!r.ok || !data.success) {
              throw new Error(data.error || 'Verification failed');
            }
            alert(`Order confirmed! Receipt sent to ${profile.email}. Ref: ${response.reference}`);
            setCart([]);
            setCartOpen(false);
            loadProducts();
          })
          .catch(() =>
            alert(`Payment received (Ref: ${response.reference}), but order sync failed. Please contact us on WhatsApp with your reference.`)
          )
          .finally(() => setProcessing(false));
      },
    });
    handler.openIframe();
  };

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    if (q && !p.name?.toLowerCase().includes(q) && !p.description?.toLowerCase().includes(q)) return false;
    if (activeTab === '5-Star Rated') return (p.rating || 4.9) >= 4.8;
    if (activeTab === 'Best-Selling') return (p.sold_count || 0) >= 100;
    if (activeTab === 'Low Stock') return p.stock_quantity <= 12;
    if (activeTab === 'Abayas' || activeTab === 'Fabrics') return p.category === activeTab;
    return true;
  });

  const bg = darkMode ? '#09090b' : '#f4f4f6';
  const cardBg = darkMode ? '#18181b' : '#ffffff';
  const text = darkMode ? '#f4f4f5' : '#111111';
  return (
    <div style={{ minHeight: '100vh', backgroundColor: bg, color: text, fontFamily: 'sans-serif', paddingBottom: '78px' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 20, background: cardBg, padding: '10px 12px', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', border: '2px solid #111', borderRadius: '24px', padding: '3px 3px 3px 14px', background: '#fff' }}>
            <input
              type="text"
              placeholder="Search Abayas, Silk, Lace, Palazzo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '13.5px', color: '#111', background: 'transparent' }}
            />
            <span style={{ background: '#111', color: '#fff', borderRadius: '20px', padding: '6px 13px', fontSize: '12px' }}>🔍</span>
          </div>
          <button type="button" onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')} style={{ border: '1px solid #ccc', background: cardBg, color: text, borderRadius: '8px', padding: '8px 10px', fontSize: '14px', cursor: 'pointer' }}>
            {viewMode === 'grid' ? '☰' : '⊞'}
          </button>
        </div>

        <div style={{ maxWidth: '820px', margin: '8px auto 0', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#15803d', fontWeight: 'bold', background: '#f0fdf4', padding: '5px 10px', borderRadius: '6px' }}>
          <span>✓ Fast Delivery in Kano &amp; Nationwide</span>
          <span>✓ Verified Fabric Quality</span>
        </div>

        <div style={{ maxWidth: '820px', margin: '8px auto 0', display: 'flex', gap: '14px', overflowX: 'auto', fontSize: '13px' }}>
          {['All', '5-Star Rated', 'Best-Selling', 'Low Stock', 'Abayas', 'Fabrics'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                border: 'none',
                background: 'none',
                padding: '4px 0',
                fontWeight: activeTab === tab ? 'bold' : 'normal',
                color: activeTab === tab ? '#fb7701' : (darkMode ? '#a1a1aa' : '#555'),
                borderBottom: activeTab === tab ? '2.5px solid #fb7701' : '2.5px solid transparent',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: '820px', margin: '10px auto 0', padding: '0 10px' }}>
        <div style={{ background: 'linear-gradient(90deg, #111827, #9a3412)', color: '#fff', padding: '12px 16px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 'bold' }}>⚡ Shop The A • Today&apos;s Deals</div>
            <div style={{ fontSize: '11.5px', color: '#fde68a' }}>Tap any fabric to pick colors, yards &amp; read reviews</div>
          </div>
          <span style={{ background: '#fb7701', padding: '5px 10px', borderRadius: '14px', fontSize: '11px', fontWeight: 'bold' }}>Bulk Saver</span>
        </div>
      </div>

      <div style={{ maxWidth: '820px', margin: '10px auto', padding: '0 10px' }}>
        <div style={{ fontSize: '15px', fontWeight: 'bold', margin: '6px 0 10px' }}>More to love</div>
        <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'grid' ? 'repeat(2, 1fr)' : '1fr', gap: '10px' }}>
          {filtered.map((item) => {
            const colors = item.colors?.length ? item.colors : ['Black', 'Navy Blue', 'Wine'];
            const isList = viewMode === 'list';
            return (
              <div
                key={item.id}
                onClick={() => setSelectedProduct(item)}
                style={{
                  background: cardBg,
                  borderRadius: '10px',
                  overflow: 'hidden',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: isList ? 'row' : 'column',
                }}
              >
                <div style={{ position: 'relative', width: isList ? '125px' : '100%', height: isList ? '125px' : '175px', flexShrink: 0, background: '#eee' }}>
                  {item.image_url && <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  <span style={{ position: 'absolute', bottom: '6px', left: '6px', background: 'rgba(0,0,0,0.68)', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>
                    {colors.length} colors
                  </span>
                </div>

                <div style={{ padding: '8px 10px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                      <div>
                        <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#fb7701' }}>₦{Number(item.price_per_yard).toLocaleString()}</span>
                        {item.old_price && <span style={{ fontSize: '11px', textDecoration: 'line-through', color: '#9ca3af', marginLeft: '4px' }}>₦{Number(item.old_price).toLocaleString()}</span>}
                      </div>
                      <span style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '2px 7px', fontSize: '11px' }}>+🛒</span>
                    </div>
                    {item.stock_quantity <= 12 && (
                      <div style={{ color: '#ea580c', fontSize: '10.5px', fontWeight: 'bold', marginTop: '3px' }}>🔥 ONLY {item.stock_quantity} LEFT</div>
                    )}
                  </div>

                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', color: '#f59e0b' }}>★★★★★</span>
                    <span style={{ fontSize: '10.5px', color: '#6b7280' }}>{item.sold_count || 150}+ sold</span>
                    <span style={{ background: '#7e22ce', color: '#fff', fontSize: '9.5px', padding: '1px 5px', borderRadius: '3px', fontWeight: 'bold' }}>Star seller</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} onAddToCart={handleAddToCart} darkMode={darkMode} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} setCart={setCart} profile={profile} setProfile={setProfile} onCheckout={handleCheckout} processing={processing} darkMode={darkMode} />
      <YouDrawer open={youOpen} onClose={() => setYouOpen(false)} profile={profile} setProfile={setProfile} darkMode={darkMode} setDarkMode={setDarkMode} viewMode={viewMode} setViewMode={setViewMode} />

      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: cardBg, borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-around', padding: '7px 0', zIndex: 30 }}>
        <button type="button" onClick={() => { setActiveTab('All'); setCartOpen(false); setYouOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ border: 'none', background: 'none', color: '#fb7701', fontWeight: 'bold', fontSize: '11px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontSize: '18px' }}>🏠</span>Home
        </button>
        <button type="button" onClick={() => { setActiveTab(activeTab === 'Abayas' ? 'Fabrics' : 'Abayas'); setCartOpen(false); setYouOpen(false); }} style={{ border: 'none', background: 'none', color: text, fontSize: '11px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontSize: '18px' }}>👗</span>Categories
        </button>
        <button type="button" onClick={() => { setYouOpen(true); setCartOpen(false); }} style={{ border: 'none', background: 'none', color: text, fontSize: '11px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontSize: '18px' }}>👤</span>You
        </button>
        <button type="button" onClick={() => { setCartOpen(true); setYouOpen(false); }} style={{ border: 'none', background: 'none', color: text, fontWeight: 'bold', fontSize: '11px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontSize: '18px' }}>🛒</span>Cart ({cartCount})
        </button>
      </nav>
    </div>
  );
}
