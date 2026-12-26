'use client';

export default function CartDrawer({
  open,
  onClose,
  cart,
  setCart,
  profile,
  setProfile,
  onCheckout,
  processing,
  darkMode,
}) {
  if (!open) return null;

  const total = cart.reduce((sum, c) => sum + c.pricePerYard * c.yards, 0);
  const bg = darkMode ? '#18181b' : '#ffffff';
  const text = darkMode ? '#f4f4f5' : '#111111';

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: bg, color: text, width: '100%', maxWidth: '640px', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '18px', maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0 }}>Shopping Cart ({cart.length})</h3>
          <button type="button" onClick={onClose} style={{ border: 'none', background: '#f3f4f6', color: '#111', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }}>✕</button>
        </div>

        {cart.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#6b7280', padding: '24px 0' }}>Your cart is empty. Tap any fabric to choose colors and yards!</p>
        ) : (
          <>
            {cart.map((item, idx) => (
              <div key={`${item.productId}-${item.color}`} style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #e5e7eb' }}>
                {item.image_url && (
                  <img src={item.image_url} alt={item.name} style={{ width: '54px', height: '54px', borderRadius: '8px', objectFit: 'cover' }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{item.name}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>Color: <strong>{item.color}</strong> • {item.yards} yard(s)</div>
                  <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#fb7701' }}>₦{(item.pricePerYard * item.yards).toLocaleString()}</div>
                </div>
                <button type="button" onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))} style={{ color: '#ef4444', border: 'none', background: 'none', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer' }}>
                  Remove
                </button>
              </div>
            ))}

            <div style={{ marginTop: '14px', display: 'grid', gap: '8px' }}>
              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>Delivery Address &amp; Contact</div>
              <input type="text" placeholder="Full Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
              <input type="email" placeholder="Email Address (for receipt)" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
              <input type="tel" placeholder="Phone / WhatsApp (e.g. 0803...)" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
              <input type="text" placeholder="Delivery Address (Street, Area, City, State)" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }} />
            </div>

            <button
              type="button"
              onClick={onCheckout}
              disabled={processing}
              style={{ width: '100%', marginTop: '14px', padding: '14px', background: 'linear-gradient(90deg, #ff5000, #fb7701)', color: '#fff', border: 'none', borderRadius: '24px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
            >
              {processing ? 'Processing Payment...' : `Pay Securely — ₦${total.toLocaleString()}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
