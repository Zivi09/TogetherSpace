import React, { useMemo, useState } from 'react';
import { Pin, Plus, Search, Trash2, CheckSquare, Square, Eye, Edit3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChecklistItem, Note, NoteCategory } from '../types';

const CATEGORIES: NoteCategory[] = ['Personal', 'Creative', 'Home', 'Travel', 'Work', 'Ideas', 'Other'];

export const NotesView: React.FC = () => {
  const { notes, addNote, updateNote, deleteNote, activeSpaceId } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<NoteCategory | 'All'>('All');
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const [previewMode, setPreviewMode] = useState(false);
  const [newCheckText, setNewCheckText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => (category === 'All' ? true : n.category === category))
      .filter(
        (n) =>
          !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, category, search]);

  const activeNote: Note | undefined =
    notes.find((n) => n.id === selectedId) ?? filtered[0];

  const handleCreate = () => {
    const created = addNote({
      spaceId: activeSpaceId,
      title: 'Untitled Note',
      emoji: '📝',
      category: 'Personal',
      content: '',
      pinned: false,
      checklist: [],
    });
    setSelectedId(created.id);
    setPreviewMode(false);
  };

  const addChecklistItem = () => {
    if (!activeNote || !newCheckText.trim()) return;
    const next: ChecklistItem[] = [
      ...activeNote.checklist,
      { id: Math.random().toString(36).slice(2, 9), text: newCheckText.trim(), checked: false },
    ];
    updateNote(activeNote.id, { checklist: next });
    setNewCheckText('');
  };

  const toggleChecklistItem = (itemId: string) => {
    if (!activeNote) return;
    updateNote(activeNote.id, {
      checklist: activeNote.checklist.map((c) =>
        c.id === itemId ? { ...c, checked: !c.checked } : c
      ),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>Notes & Checklists</h1>
          <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Write freely, pin what matters, and keep checklists right inside your notes.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleCreate}>
          <Plus size={16} /> New Note
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <div style={{ position: 'relative', minWidth: 220, flex: '1 1 220px', maxWidth: 320 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-secondary)' }} />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Search notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className={`pill ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={`pill ${category === c ? 'active' : ''}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Split View */}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              No notes match your filter.
            </div>
          ) : (
            filtered.map((n) => {
              const done = n.checklist.filter((c) => c.checked).length;
              const isSelected = activeNote?.id === n.id;
              return (
                <div
                  key={n.id}
                  className="card"
                  onClick={() => setSelectedId(n.id)}
                  style={{
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                    padding: '14px 16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 15 }}>
                      <span>{n.emoji || '📝'}</span>
                      <span>{n.title || 'Untitled Note'}</span>
                    </div>
                    <button
                      className="btn btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateNote(n.id, { pinned: !n.pinned });
                      }}
                      title={n.pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin size={13} color={n.pinned ? 'var(--primary)' : 'var(--text-secondary)'} />
                    </button>
                  </div>
                  <p style={{ margin: '6px 0 8px', fontSize: 13, color: 'var(--text-secondary)' }}>
                    {n.content ? n.content.slice(0, 90) : 'Empty note'}
                  </p>
                  <div style={{ display: 'flex', gap: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span className="space-badge">{n.category}</span>
                    {n.checklist.length > 0 && (
                      <span>✓ {done}/{n.checklist.length}</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Editor */}
        {activeNote ? (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
                <input
                  className="input"
                  style={{ width: 52, textAlign: 'center', fontSize: 18 }}
                  value={activeNote.emoji ?? ''}
                  onChange={(e) => updateNote(activeNote.id, { emoji: e.target.value })}
                  placeholder="📝"
                />
                <input
                  className="input"
                  style={{ fontWeight: 600, fontSize: 16 }}
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  placeholder="Note title"
                />
              </div>
              <button
                className="btn btn-sm"
                onClick={() => setPreviewMode((p) => !p)}
                title={previewMode ? 'Edit' : 'Read mode'}
              >
                {previewMode ? <Edit3 size={14} /> : <Eye size={14} />}
                {previewMode ? 'Edit' : 'Read'}
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  deleteNote(activeNote.id);
                  setSelectedId(null);
                }}
                title="Delete note"
              >
                <Trash2 size={14} color="var(--error)" />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={activeNote.category}
                onChange={(e) =>
                  updateNote(activeNote.id, { category: e.target.value as NoteCategory })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                By {activeNote.authorName}
              </span>
            </div>

            {previewMode ? (
              <div style={{ padding: '10px 4px', whiteSpace: 'pre-wrap', fontSize: 14.5, lineHeight: 1.65 }}>
                {activeNote.content || <span style={{ color: 'var(--text-secondary)' }}>Nothing written yet.</span>}
              </div>
            ) : (
              <textarea
                className="textarea"
                rows={7}
                value={activeNote.content}
                onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                placeholder="Write your thoughts... (# Heading, **bold**, - bullet)"
              />
            )}

            {/* Embedded Checklist */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Checklist</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                {activeNote.checklist.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleChecklistItem(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'none',
                      border: 'none',
                      padding: '4px 0',
                      textAlign: 'left',
                      fontSize: 14,
                      textDecoration: item.checked ? 'line-through' : 'none',
                      color: item.checked ? 'var(--text-secondary)' : 'var(--text)',
                    }}
                  >
                    {item.checked ? (
                      <CheckSquare size={16} color="var(--sage)" />
                    ) : (
                      <Square size={16} color="var(--text-secondary)" />
                    )}
                    <span>{item.text}</span>
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Add checklist item..."
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()}
                />
                <button className="btn btn-sm" onClick={addChecklistItem}>Add</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
