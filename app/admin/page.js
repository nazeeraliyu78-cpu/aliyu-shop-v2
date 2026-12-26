'use client';
import { useState } from 'react';

export default function AdminOrdersPage() {
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');

  async function fetchOrders(adminPass = password) {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { 'x-admin-password': adminPass },
      });
      if (!res.ok) {
        alert('Incorrect Admin Password.');
        setUnlocked(false);
        return;
      }
      const data = await res.json();
      setOrders(data.orders || []);
      setUnlocked(true);
    } catch {
      alert('Network error loading orders.');
    } finally {
      setLoading(false);
    }
  }

  async function toggleStatus(order) {
    const nextStatus = order.status === 'delivered' ? 'paid' : 'delivered';
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify({ id: order.id, status: nextStatus }),
    });

    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
    }
  }

  function formatWhatsAppNumber(rawPhone) {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 11) {
      return '234' + digits.slice(1);
    }
    return digits;
  }

  if (!unlocked) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f4f4f9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'sans-serif' }}>
        <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '360px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
          <h2 style={{ margin: '0 0 8px', color: '#111' }}>Shop The A — Admin</h2>
          <p style={{ margin: '0 0 16px', color: '#666', fontSize: '14px' }}>
            Enter your admin password to view paid orders, colors, and delivery addresses.
          </p>
          <input
            type="password"
            placeholder="Admin Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #ccc', marginBottom: '12px', fontSize: '15px', boxSizing: 'border-box' }}
          />
          <button
            type="button"
            onClick={() => fetchOrders(password)}
            disabled={loading || !password}
            style={{ width: '100%', padding: '12px', background: '#111', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
          >
            {loading ? 'Checking...' : 'Open Orders Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) =>
    filter === 'all' ? true : o.status === filter
  );
  const totalSales = orders.reduce((sum, o) => sum + Number(o.amount_paid || 0), 0);
  const pendingCount = orders.filter((o) => o.status !== 'delivered').length;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f4f4f9', fontFamily: 'sans-serif', padding: '16px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <header style={{ background: '#111', color: '#fff', padding: '18px', borderRadius: '10px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ margin: 0, fontSize: '20px' }}>Orders &amp; Deliveries</h1>
            <button
              type="button"
              onClick={() => fetchOrders(password)}
              style={{ padding: '8px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.3)', background: '#27272a', color: '#fff', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {loading ? 'Refreshing...' : '↻ Refresh'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
            <div style={{ flex: 1, background: '#1f2937', padding: '10px', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: '#9ca3af' }}>TOTAL REVENUE</div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#22c55e' }}>₦{totalSales.toLocaleString()}</div>
            </div>
            <div style={{ flex: 1, background: '#1f2937', padding: '10px', borderRadius: '8px' }}>
              <div style={{ fontSize: '11px', color: '#9ca3af' }}>PENDING DELIVERY</div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#facc15' }}>{pendingCount}</div>
            </div>
          </div>
        </header>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {['all', 'paid', 'delivered'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #ddd',
                background: filter === tab ? '#111' : '#fff',
                color: filter === tab ? '#fff' : '#111',
                fontWeight: 'bold',
                fontSize: '13px',
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {tab} ({tab === 'all' ? orders.length : orders.filter((o) => o.status === tab).length})
            </button>
          ))}
        </div>

        {filteredOrders.length === 0 ? (
          <div style={{ background: '#fff', padding: '24px', borderRadius: '10px', textAlign: 'center', color: '#666' }}>
            No orders found in this tab.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered = order.status === 'delivered';
            const waNumber = formatWhatsAppNumber(order.customer_phone);

            return (
              <div
                key={order.id}
                style={{
                  background: '#fff',
                  padding: '16px',
                  borderRadius: '10px',
                  marginBottom: '12px',
                  borderLeft: `5px solid ${isDelivered ? '#22c55e' : '#eab308'}`,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '16px', color: '#111' }}>
                    {order.product_name} ({order.selected_color || 'Default'}, {order.yards} yd{order.yards > 1 ? 's' : ''})
                  </strong>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      background: isDelivered ? '#dcfce7' : '#fef9c3',
                      color: isDelivered ? '#166534' : '#854d0e',
                      textTransform: 'uppercase',
                    }}
                  >
                    {order.status || 'paid'}
                  </span>
                </div>

                <div style={{ fontSize: '14px', color: '#374151', lineHeight: '1.6' }}>
                  <div><strong>Paid:</strong> ₦{Number(order.amount_paid).toLocaleString()} <span style={{ color: '#9ca3af', fontSize: '12px' }}>({order.paystack_reference})</span></div>
                  <div><strong>Customer:</strong> {order.customer_name}</div>
                  <div><strong>Phone:</strong> {order.customer_phone}</div>
                  <div><strong>Address:</strong> {order.delivery_address}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                    {new Date(order.created_at).toLocaleString()}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                  <a
                    href={`tel:${order.customer_phone}`}
                    style={{ flex: 1, textAlign: 'center', padding: '10px', background: '#f3f4f6', color: '#111', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold', fontSize: '13px' }}
                  >
                    📞 Call
                  </a>
                  <a
                    href={`https://wa.me{waNumber}?text=${encodeURIComponent(`Hello ${order.customer_name}, your Shop The A order (${order.product_name} - ${order.selected_color}, ${order.yards} yards) is ready for delivery!`)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, textAlign: 'center', padding: '10px', background: '#25D366', color: '#fff', borderRadius: '6px', textDecoration: 'none', fontWeight: 'bold', fontSize: '13px' }}
                  >
                    💬 WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleStatus(order)}
                    style={{ flex: 1.4, padding: '10px', background: isDelivered ? '#e5e7eb' : '#0ba4db', color: isDelivered ? '#374151' : '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
                  >
                    {isDelivered ? 'Undo Delivered' : '✓ Mark Delivered'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
