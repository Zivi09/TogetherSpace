import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Pin,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavTab } from '../types';

export const HomeView: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const {
    displayName,
    spaces,
    activeSpace,
    notes,
    allNotes,
    reminders,
    allReminders,
    memos,
    allMemos,
    photos,
    allPhotos,
    toggleReminder,
  } = useApp();

  const [scope, setScope] = useState<'all' | 'current'>('all');

  const spaceLabel = (spaceId: string | null) =>
    spaceId === null ? 'Personal' : spaces.find((s) => s.id === spaceId)?.name ?? 'Shared';

  const visibleNotes = scope === 'all' ? allNotes : notes;
  const visibleReminders = scope === 'all' ? allReminders : reminders;
  const visibleMemos = scope === 'all' ? allMemos : memos;
  const visiblePhotos = scope === 'all' ? allPhotos : photos;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const today = new Date().toISOString().slice(0, 10);
  const openReminders = visibleReminders.filter((r) => !r.completed);
  const dueOrOverdue = openReminders.filter((r) => r.dueDate && r.dueDate <= today);
  const upNext = [...openReminders]
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .slice(0, 4);

  const recentNotes = [...visibleNotes]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  const latestMemo = visibleMemos[visibleMemos.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
            {dateLabel} · {activeSpace ? `${activeSpace.name} (${activeSpace.type})` : 'Personal Space'}
          </p>
          <h1 style={{ margin: '4px 0 0', fontSize: 30 }}>
            {greeting}, {displayName}.
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className={`pill ${scope === 'all' ? 'active' : ''}`} onClick={() => setScope('all')}>
            All Spaces
          </button>
          <button className={`pill ${scope === 'current' ? 'active' : ''}`} onClick={() => setScope('current')}>
            {activeSpace ? activeSpace.name : 'Personal Only'}
          </button>
          <button className="btn btn-sm" onClick={() => onNavigate('notes')}>
            + New Note
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('tasks')}>
            + New Task
          </button>
        </div>
      </div>

      {/* Due Today / Overdue Alert */}
      {dueOrOverdue.length > 0 && (
        <div
          className="card"
          style={{
            background: 'var(--amber-light)',
            borderColor: 'var(--amber)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '13px 18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="var(--amber)" />
            <span style={{ fontSize: 14, fontWeight: 500 }}>
              You have <strong>{dueOrOverdue.length}</strong> reminder{dueOrOverdue.length > 1 ? 's' : ''} due today or overdue.
            </span>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('tasks')}>
            View tasks <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid-4" data-tour="dashboard">
        <button className="card" style={{ textAlign: 'left', border: '1px solid var(--border)' }} onClick={() => onNavigate('notes')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: 13 }}>
            <span>Notes</span>
            <FileText size={16} color="var(--primary)" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 6, fontFamily: 'var(--font-serif)' }}>
            {visibleNotes.length}
          </div>
        </button>

        <button className="card" style={{ textAlign: 'left', border: '1px solid var(--border)' }} onClick={() => onNavigate('tasks')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: 13 }}>
            <span>Open Tasks</span>
            <CheckCircle2 size={16} color="var(--sage)" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 6, fontFamily: 'var(--font-serif)' }}>
            {openReminders.length}
          </div>
        </button>

        <button className="card" style={{ textAlign: 'left', border: '1px solid var(--border)' }} onClick={() => onNavigate('memos')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: 13 }}>
            <span>Quick Memos</span>
            <MessageCircle size={16} color="var(--amber)" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 6, fontFamily: 'var(--font-serif)' }}>
            {visibleMemos.length}
          </div>
        </button>

        <button className="card" style={{ textAlign: 'left', border: '1px solid var(--border)' }} onClick={() => onNavigate('gallery')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: 13 }}>
            <span>Memories</span>
            <ImageIcon size={16} color="var(--slate)" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 6, fontFamily: 'var(--font-serif)' }}>
            {visiblePhotos.length}
          </div>
        </button>
      </div>

      {/* Main 2-column content */}
      <div className="grid-2">
        {/* Up Next Reminders */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Up Next</h2>
            <button className="btn btn-sm" onClick={() => onNavigate('tasks')}>
              All tasks
            </button>
          </div>
          {upNext.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
              Nothing pending right now. Enjoy the quiet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upNext.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-variant)',
                  }}
                >
                  <button
                    onClick={() => toggleReminder(r.id)}
                    style={{ background: 'none', border: 'none', padding: 0, marginTop: 2 }}
                    aria-label="Complete reminder"
                  >
                    <Circle size={18} color="var(--primary)" />
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{r.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {scope === 'all' && <span className="space-badge">{spaceLabel(r.spaceId)}</span>}
                      <span>
                        {r.dueDate ? r.dueDate : 'No due date'}
                        {r.dueTime ? ` · ${r.dueTime}` : ''}
                        {r.assignedToName ? ` · For ${r.assignedToName}` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Notes & Latest Memo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Recent Notes</h2>
              <button className="btn btn-sm" onClick={() => onNavigate('notes')}>
                Open notes
              </button>
            </div>
            {recentNotes.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
                No notes in this space yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recentNotes.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => onNavigate('notes')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-variant)',
                      border: 'none',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500 }}>
                      <span>{n.emoji || '📝'}</span>
                      <span>{n.title}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {n.pinned && <Pin size={13} color="var(--primary)" />}
                      {n.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Latest Memo</h2>
              <button className="btn btn-sm" onClick={() => onNavigate('memos')}>
                Stream
              </button>
            </div>
            {latestMemo ? (
              <div style={{ background: 'var(--surface-variant)', padding: '12px 14px', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  <strong>{latestMemo.authorName}</strong> ·{' '}
                  {new Date(latestMemo.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <p style={{ margin: 0, fontSize: 14 }}>{latestMemo.text}</p>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
                Drop a quick thought in Memos anytime.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
