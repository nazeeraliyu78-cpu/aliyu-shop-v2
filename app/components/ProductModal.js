'use client';
import { useEffect, useState } from 'react';

const COLOR_HEX = {
  Black: '#111111',
  'Navy Blue': '#1e3a8a',
  Wine: '#7f1d1d',
  Emerald: '#065f46',
  White: '#f8fafc',
  Gold: '#ca8a04',
  Beige: '#d6d3d1',
  Pink: '#db2777',
};

export default function ProductModal({ product, onClose, onAddToCart, darkMode }) {
  const colors = product?.colors?.length ? product.colors : ['Black', 'Navy Blue', 'Wine', 'Emerald', 'Gold'];
  const [selectedColor, setSelectedColor] = useState(colors[0]);
  const [yards, setYards] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [revName, setRevName] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revStars, setRevStars] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product?.id) return;
    setSelectedColor(colors[0]);
    setYards(1);
    fetch(`/api/reviews?productId=${product.id}`)
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews || []))
      .catch(() => {});
  }, [product?.id]);

  if (!product) return null;

  async function submitReview(e) {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          customerName: revName,
          rating: revStars,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setRevName('');
        setRevComment('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const bg = darkMode ? '#18181b' : '#ffffff';
  const text = darkMode ? '#f4f4f5' : '#111111';
  const subText = darkMode ? '#a1a1aa' : '#555555';
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 50, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: bg, color: text, width: '100%', maxWidth: '640px', borderTopLeftRadius: '18px', borderTopRightRadius: '18px', padding: '18px', maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {product.image_url && (
            <img src={product.image_url} alt={product.name} style={{ width: '84px', height: '84px', borderRadius: '10px', objectFit: 'cover' }} />
          )}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ fontSize: '21px', fontWeight: 'bold', color: '#fb7701' }}>₦{Number(product.price_per_yard).toLocaleString()}</span>
              {product.old_price && (
                <span style={{ fontSize: '13px', textDecoration: 'line-through', color: '#9ca3af' }}>₦{Number(product.old_price).toLocaleString()}</span>
              )}
              <span style={{ fontSize: '12px', color: subText }}>/ yard</span>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 'bold', marginTop: '2px' }}>{product.name}</div>
            <div style={{ fontSize: '12px', color: '#16a34a', fontWeight: 'bold', marginTop: '2px' }}>
              ✓ In Stock: {product.stock_quantity} yards • ★ {product.rating || 4.9} ({product.sold_count || 150}+ sold)
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ border: 'none', background: '#f3f4f6', color: '#111', borderRadius: '50%', width: '32px', height: '32px', fontSize: '16px', cursor: 'pointer' }}>✕</button>
        </div>

        {product.description && (
          <p style={{ fontSize: '13px', color: subText, margin: '10px 0' }}>{product.description}</p>
        )}

        <div style={{ marginTop: '12px' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '8px' }}>
            Color: <span style={{ color: '#fb7701' }}>{selectedColor}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedColor(c)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: selectedColor === c ? '2px solid #fb7701' : '1px solid #d1d5db',
                  background: selectedColor === c ? (darkMode ? '#27272a' : '#fff7ed') : (darkMode ? '#18181b' : '#fff'),
                  color: text,
                  fontSize: '13px',
                  fontWeight: selectedColor === c ? 'bold' : 'normal',
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: '13px', height: '13px', borderRadius: '50%', background: COLOR_HEX[c] || '#6b7280', border: '1px solid #999' }} />
                {c}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', padding: '10px 12px', background: darkMode ? '#27272a' : '#f8fafc', borderRadius: '10px' }}>
          <span style={{ fontWeight: 'bold', fontSize: '14px' }}>Quantity (Yards)</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button type="button" onClick={() => setYards((y) => Math.max(1, y - 1))} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #ccc', background: '#fff', color: '#111', fontWeight: 'bold' }}>-</button>
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>{yards}</span>
            <button type="button" onClick={() => setYards((y) => Math.min(product.stock_quantity, y + 1))} style={{ width: '32px', height: '32px', borderRadius: '6px', border: '1px solid #ccc', background: '#fff', color: '#111', fontWeight: 'bold' }}>+</button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddToCart(product, selectedColor, yards)}
          style={{ width: '100%', marginTop: '14px', padding: '14px', background: 'linear-gradient(90deg, #ff5000, #fb7701)', color: '#fff', border: 'none', borderRadius: '24px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
        >
          Add to Cart — ₦{(Number(product.price_per_yard) * yards).toLocaleString()}
        </button>

        <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
            Customer Reviews ({reviews.length + 1}) • {product.rating || 4.9} ★
          </div>

          <div style={{ fontSize: '12.5px', background: darkMode ? '#27272a' : '#f9fafb', padding: '10px', borderRadius: '8px', marginBottom: '8px' }}>
            <strong>Amina K.</strong> <span style={{ color: '#f59e0b' }}>★★★★★</span>
            <div style={{ color: subText, marginTop: '2px' }}>Rich fabric quality, true to color and arrived fast!</div>
          </div>

          {reviews.map((r) => (
            <div key={r.id} style={{ fontSize: '12.5px', background: darkMode ? '#27272a' : '#f9fafb', padding: '10px', borderRadius: '8px', marginBottom: '8px' }}>
              <strong>{r.customer_name}</strong> <span style={{ color: '#f59e0b' }}>{'★'.repeat(r.rating || 5)}</span>
              <div style={{ color: subText, marginTop: '2px' }}>{r.comment}</div>
            </div>
          ))}

          <form onSubmit={submitReview} style={{ marginTop: '10px', display: 'grid', gap: '6px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold' }}>Write a Review</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input type="text" placeholder="Your Name" value={revName} onChange={(e) => setRevName(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '12px' }} />
              <select value={revStars} onChange={(e) => setRevStars(Number(e.target.value))} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '12px' }}>
                <option value={5}>5 ★</option>
                <option value={4}>4 ★</option>
                <option value={3}>3 ★</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input type="text" placeholder="Share how the fabric looks & feels..." value={revComment} onChange={(e) => setRevComment(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '12px' }} />
              <button type="submit" disabled={submitting} style={{ padding: '8px 14px', background: '#111', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                {submitting ? '...' : 'Post'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
