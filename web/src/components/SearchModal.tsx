import React, { useMemo, useState } from 'react';
import { Search, FileText, CheckSquare, MessageCircle, Image as ImageIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavTab } from '../types';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose, onNavigate }) => {
  const { notes, reminders, memos, photos, activeSpace } = useApp();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { notes: [], reminders: [], memos: [], photos: [] };
    return {
      notes: notes.filter(
        (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      ),
      reminders: reminders.filter(
        (r) => r.title.toLowerCase().includes(q) || (r.notes ?? '').toLowerCase().includes(q)
      ),
      memos: memos.filter((m) => m.text.toLowerCase().includes(q)),
      photos: photos.filter(
        (p) =>
          p.title.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q)
      ),
    };
  }, [query, notes, reminders, memos, photos]);

  if (!open) return null;

  const total =
    results.notes.length +
    results.reminders.length +
    results.memos.length +
    results.photos.length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Search size={18} color="var(--text-secondary)" />
          <input
            autoFocus
            className="input"
            style={{ border: 'none', padding: '4px 0', fontSize: 15 }}
            placeholder={`Search in ${activeSpace ? activeSpace.name : 'Personal Space'}...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="btn btn-sm" onClick={onClose} aria-label="Close search">
            <X size={15} />
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          {!query.trim() ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: 0 }}>
              Type to search notes, reminders, quick memos, and gallery photos in this space.
            </p>
          ) : total === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: 0 }}>
              Nothing matched “{query}”.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {results.notes.map((n) => (
                <button
                  key={n.id}
                  className="space-option"
                  onClick={() => {
                    onNavigate('notes');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={15} color="var(--primary)" />
                    <strong style={{ color: 'var(--text)' }}>{n.title}</strong>
                  </span>
                  <span className="space-badge">Note</span>
                </button>
              ))}
              {results.reminders.map((r) => (
                <button
                  key={r.id}
                  className="space-option"
                  onClick={() => {
                    onNavigate('tasks');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckSquare size={15} color="var(--sage)" />
                    <strong style={{ color: 'var(--text)' }}>{r.title}</strong>
                  </span>
                  <span className="space-badge">Task</span>
                </button>
              ))}
              {results.memos.map((m) => (
                <button
                  key={m.id}
                  className="space-option"
                  onClick={() => {
                    onNavigate('memos');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MessageCircle size={15} color="var(--amber)" />
                    <span style={{ color: 'var(--text)' }}>{m.text.slice(0, 60)}</span>
                  </span>
                  <span className="space-badge">Memo</span>
                </button>
              ))}
              {results.photos.map((p) => (
                <button
                  key={p.id}
                  className="space-option"
                  onClick={() => {
                    onNavigate('gallery');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ImageIcon size={15} color="var(--slate)" />
                    <strong style={{ color: 'var(--text)' }}>{p.title}</strong>
                  </span>
                  <span className="space-badge">Photo</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
