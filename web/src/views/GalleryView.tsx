import React, { useMemo, useState } from 'react';
import { Heart, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GalleryPhoto, PhotoCategory } from '../types';

const PHOTO_CATEGORIES: PhotoCategory[] = [
  'House', 'Fashion', 'Food', 'Travel', 'Places', 'Nature', 'Events', 'Other',
];

export const GalleryView: React.FC = () => {
  const { photos, addPhoto, updatePhoto, deletePhoto, activeSpaceId } = useApp();
  const [filter, setFilter] = useState<'All' | 'Favorites' | PhotoCategory>('All');
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('Other');
  const [previewUrl, setPreviewUrl] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'All') return photos;
    if (filter === 'Favorites') return photos.filter((p) => p.favorite);
    return photos.filter((p) => p.category === filter);
  }, [photos, filter]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) return;
    addPhoto({
      spaceId: activeSpaceId,
      url: previewUrl,
      title: title.trim() || 'Untitled Memory',
      description: description.trim() || undefined,
      category,
      favorite: false,
    });
    setTitle('');
    setDescription('');
    setPreviewUrl('');
    setShowUpload(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>Memories Gallery</h1>
          <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Keep favorite photos, places, and everyday moments organized by space.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
          <Plus size={16} /> Add Photo
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button className={`pill ${filter === 'All' ? 'active' : ''}`} onClick={() => setFilter('All')}>All</button>
        <button className={`pill ${filter === 'Favorites' ? 'active' : ''}`} onClick={() => setFilter('Favorites')}>
          ♥ Favorites
        </button>
        {PHOTO_CATEGORIES.map((c) => (
          <button key={c} className={`pill ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>
            {c}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="card" style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          No photos in this view yet.
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="card"
              style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => setSelected(p)}
            >
              <div style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface-variant)' }}>
                <img src={p.url} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    updatePhoto(p.id, { favorite: !p.favorite });
                  }}
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 999,
                    padding: 6,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                  aria-label="Toggle favorite"
                >
                  <Heart size={15} fill={p.favorite ? 'var(--primary)' : 'none'} color={p.favorite ? 'var(--primary)' : 'var(--text)'} />
                </button>
              </div>
              <div style={{ padding: '12px 14px' }}>
                <div style={{ fontWeight: 600, fontSize: 14.5 }}>{p.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {p.category} · {p.authorName}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="modal-backdrop" onClick={() => setShowUpload(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>Add a Memory</h2>
              <button type="button" className="btn btn-sm" onClick={() => setShowUpload(false)}><X size={15} /></button>
            </div>
            <input type="file" accept="image/*" onChange={handleFile} />
            {previewUrl && <img src={previewUrl} alt="Preview" style={{ maxHeight: 200, borderRadius: 10, objectFit: 'cover' }} />}
            <input className="input" placeholder="Caption / Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as PhotoCategory)}>
              {PHOTO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <textarea className="textarea" rows={3} placeholder="Short story or note (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
            <button className="btn btn-primary" type="submit" disabled={!previewUrl}>Save Photo</button>
          </form>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>{selected.title}</h2>
              <button className="btn btn-sm" onClick={() => setSelected(null)}><X size={15} /></button>
            </div>
            <img src={selected.url} alt={selected.title} style={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 12 }} />
            {selected.description && <p style={{ margin: 0, fontSize: 14 }}>{selected.description}</p>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span>{selected.category} · Added by {selected.authorName}</span>
              <button
                className="btn btn-sm"
                onClick={() => {
                  deletePhoto(selected.id);
                  setSelected(null);
                }}
              >
                <Trash2 size={14} color="var(--error)" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
