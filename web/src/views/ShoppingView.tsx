import React, { useState } from 'react';
import { CheckCircle2, Circle, ExternalLink, Plus, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ShoppingView: React.FC = () => {
  const {
    shopping,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    wishlist,
    addWishlistItem,
    updateWishlistItem,
    deleteWishlistItem,
    activeSpaceId,
  } = useApp();

  const [tab, setTab] = useState<'shopping' | 'wishlist'>('shopping');

  // Shopping form
  const [itemName, setItemName] = useState('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('pcs');
  const [shopCat, setShopCat] = useState('Groceries');

  // Wishlist form
  const [wishTitle, setWishTitle] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [wishUrl, setWishUrl] = useState('');
  const [wishNotes, setWishNotes] = useState('');

  const handleAddShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    addShoppingItem({
      spaceId: activeSpaceId,
      name: itemName.trim(),
      category: shopCat,
      quantity: qty,
      unit,
      inCart: false,
    });
    setItemName('');
  };

  const handleAddWish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishTitle.trim()) return;
    addWishlistItem({
      spaceId: activeSpaceId,
      title: wishTitle.trim(),
      price: wishPrice.trim() || undefined,
      category: 'Home',
      url: wishUrl.trim() || undefined,
      notes: wishNotes.trim() || undefined,
      purchased: false,
    });
    setWishTitle('');
    setWishPrice('');
    setWishUrl('');
    setWishNotes('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>Shopping & Wishlist</h1>
          <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Shared grocery runs and things you’re saving up for.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`pill ${tab === 'shopping' ? 'active' : ''}`} onClick={() => setTab('shopping')}>
            <ShoppingBag size={14} /> Shopping List
          </button>
          <button className={`pill ${tab === 'wishlist' ? 'active' : ''}`} onClick={() => setTab('wishlist')}>
            <Sparkles size={14} /> Wishlist
          </button>
        </div>
      </div>

      {tab === 'shopping' ? (
        <>
          <form className="card" onSubmit={handleAddShop} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: '1 1 200px' }} placeholder="Add item (e.g. Sourdough)..." value={itemName} onChange={(e) => setItemName(e.target.value)} />
            <input className="input" style={{ width: 70 }} type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} />
            <input className="input" style={{ width: 90 }} placeholder="unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
            <select className="select" style={{ width: 'auto' }} value={shopCat} onChange={(e) => setShopCat(e.target.value)}>
              <option>Groceries</option>
              <option>Pantry</option>
              <option>Produce</option>
              <option>Household</option>
              <option>Other</option>
            </select>
            <button className="btn btn-primary" type="submit"><Plus size={15} /> Add</button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {shopping.map((s) => (
              <div key={s.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
                <button
                  onClick={() => toggleShoppingItem(s.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', textAlign: 'left' }}
                >
                  {s.inCart ? <CheckCircle2 size={18} color="var(--sage)" /> : <Circle size={18} color="var(--primary)" />}
                  <span style={{ fontSize: 14.5, textDecoration: s.inCart ? 'line-through' : 'none', color: s.inCart ? 'var(--text-secondary)' : 'var(--text)' }}>
                    <strong>{s.name}</strong> · {s.quantity} {s.unit}
                  </span>
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="space-badge">{s.category}</span>
                  <button className="btn btn-sm" onClick={() => deleteShoppingItem(s.id)}><Trash2 size={14} color="var(--error)" /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <form className="card" onSubmit={handleAddWish} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input className="input" style={{ flex: '1 1 220px' }} placeholder="Item title..." value={wishTitle} onChange={(e) => setWishTitle(e.target.value)} />
              <input className="input" style={{ width: 110 }} placeholder="Price ($)" value={wishPrice} onChange={(e) => setWishPrice(e.target.value)} />
              <input className="input" style={{ flex: '1 1 180px' }} placeholder="Link URL (optional)" value={wishUrl} onChange={(e) => setWishUrl(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input className="input" placeholder="Notes (optional)" value={wishNotes} onChange={(e) => setWishNotes(e.target.value)} />
              <button className="btn btn-primary" type="submit"><Plus size={15} /> Save</button>
            </div>
          </form>

          <div className="grid-2">
            {wishlist.map((w) => (
              <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15, textDecoration: w.purchased ? 'line-through' : 'none' }}>{w.title}</div>
                    {w.price && <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600 }}>{w.price}</div>}
                  </div>
                  <button className="btn btn-sm" onClick={() => deleteWishlistItem(w.id)}><Trash2 size={14} color="var(--error)" /></button>
                </div>
                {w.notes && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{w.notes}</p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                  <button className={`pill ${w.purchased ? 'active' : ''}`} onClick={() => updateWishlistItem(w.id, { purchased: !w.purchased })}>
                    {w.purchased ? 'Purchased ✓' : 'Mark purchased'}
                  </button>
                  {w.url && (
                    <a href={w.url} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ textDecoration: 'none' }}>
                      Open <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
