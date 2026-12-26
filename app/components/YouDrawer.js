'use client';
import { useState } from 'react';

export default function YouDrawer({
  open,
  onClose,
  profile,
  setProfile,
  darkMode,
  setDarkMode,
  viewMode,
  setViewMode,
}) {
  const [lookupContact, setLookupContact] = useState(profile.email || profile.phone || '');
  const [myOrders, setMyOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  if (!open) return null;

  async function trackOrders() {
    if (!lookupContact.trim()) return;
    setLoadingOrders(true);
    try {
      const res = await fetch(`/api/my-orders?contact=${encodeURIComponent(lookupContact.trim())}`);
      const data = await res.json();
      setMyOrders(data.orders || []);
    } finally {
      setLoadingOrders(false);
    }
  }

  const bg = darkMode ? '#18181b' : '#ffffff';
  const card = darkMode ? '#27272a' : '#f8fafc';
  const text = darkMode ? '#f4f4f5' : '#111111';

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: bg, color: text, width: '100%', maxWidth: '640px', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '18px', maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0 }}>You &amp; App Settings</h3>
          <button type="button" onClick={onClose} style={{ border: 'none', background: '#f3f4f6', color: '#111', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ background: card, padding: '12px', borderRadius: '10px', marginBottom: '14px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '10px' }}>⚙️ Display Settings</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => setDarkMode(!darkMode)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ccc', background: bg, color: text, fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
              {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
            <button type="button" onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #ccc', background: bg, color: text, fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
              {viewMode === 'grid' ? '☰ List View' : '⊞ Grid View'}
            </button>
          </div>
        </div>

        <div style={{ background: card, padding: '12px', borderRadius: '10px', marginBottom: '14px', display: 'grid', gap: '8px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>📍 Saved Delivery Address</div>
          <input type="text" placeholder="Full Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <input type="email" placeholder="Email Address" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <input type="tel" placeholder="Phone / WhatsApp" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc' }} />
          <input type="text" placeholder="Street, Area, City, State" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} style={{ padding: '9px', borderRadius: '6px', border: '1px solid #ccc' }} />
        </div>

        <div style={{ background: card, padding: '12px', borderRadius: '10px', marginBottom: '14px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '8px' }}>📦 Track My Orders</div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input type="text" placeholder="Enter your email or phone number" value={lookupContact} onChange={(e) => setLookupContact(e.target.value)} style={{ flex: 1, padding: '9px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '13px' }} />
            <button type="button" onClick={trackOrders} style={{ padding: '9px 14px', background: '#fb7701', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}>
              {loadingOrders ? '...' : 'Track'}
            </button>
          </div>
          {myOrders.map((o) => (
            <div key={o.id} style={{ marginTop: '8px', padding: '8px', background: bg, borderRadius: '6px', fontSize: '12.5px', borderLeft: `4px solid ${o.status === 'delivered' ? '#22c55e' : '#f59e0b'}` }}>
              <strong>{o.product_name}</strong> ({o.selected_color}, {o.yards} yds) — <strong>₦{Number(o.amount_paid).toLocaleString()}</strong>
              <div style={{ color: '#6b7280' }}>Status: <strong style={{ textTransform: 'uppercase' }}>{o.status}</strong> • Ref: {o.paystack_reference}</div>
            </div>
          ))}
        </div>

        <a href="/admin" style={{ display: 'block', textAlign: 'center', padding: '10px', color: '#6b7280', fontSize: '12px', textDecoration: 'none' }}>
          Store Owner Login (/admin) →
        </a>
      </div>
    </div>
  );
}
