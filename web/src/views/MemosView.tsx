import React, { useState } from 'react';
import { Image as ImageIcon, Reply, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const REACTIONS = ['❤️', '👍', '😂', '🎉', '🔥', '🙏'];

export const MemosView: React.FC = () => {
  const { memos, addMemo, toggleMemoReaction, deleteMemo, userId } = useApp();
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [replyToId, setReplyToId] = useState<string | undefined>();

  const replyTarget = memos.find((m) => m.id === replyToId);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !imageUrl) return;
    addMemo(text.trim(), imageUrl, replyToId);
    setText('');
    setImageUrl(undefined);
    setReplyToId(undefined);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 780 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 28 }}>Quick Memos</h1>
        <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Short thoughts, status updates, and little moments—without the noise of a group chat.
        </p>
      </div>

      {/* Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {memos.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            No memos yet. Leave the first one below.
          </div>
        ) : (
          memos.map((m) => {
            const quoted = m.replyToId ? memos.find((x) => x.id === m.replyToId) : undefined;
            return (
              <div key={m.id} className="card" style={{ padding: '14px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text)' }}>{m.authorName}</strong> ·{' '}
                    {new Date(m.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm" onClick={() => setReplyToId(m.id)} title="Reply">
                      <Reply size={13} />
                    </button>
                    {m.authorId === userId && (
                      <button className="btn btn-sm" onClick={() => deleteMemo(m.id)} title="Delete">
                        <Trash2 size={13} color="var(--error)" />
                      </button>
                    )}
                  </div>
                </div>

                {quoted && (
                  <div
                    style={{
                      borderLeft: '3px solid var(--primary)',
                      padding: '4px 10px',
                      marginBottom: 8,
                      background: 'var(--surface-variant)',
                      borderRadius: '0 8px 8px 0',
                      fontSize: 12.5,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <strong>{quoted.authorName}:</strong> {quoted.text.slice(0, 80)}
                  </div>
                )}

                {m.text && <p style={{ margin: '0 0 8px', fontSize: 14.5 }}>{m.text}</p>}
                {m.imageUrl && (
                  <img
                    src={m.imageUrl}
                    alt="Memo attachment"
                    style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 'var(--radius-sm)', marginBottom: 8, objectFit: 'cover' }}
                  />
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {REACTIONS.map((emoji) => {
                    const found = m.reactions.find((r) => r.emoji === emoji);
                    const active = found?.users.includes(userId);
                    return (
                      <button
                        key={emoji}
                        className={`pill ${active ? 'active' : ''}`}
                        style={{ padding: '3px 9px', fontSize: 12 }}
                        onClick={() => toggleMemoReaction(m.id, emoji)}
                      >
                        {emoji} {found && found.users.length > 0 ? found.users.length : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form className="card" onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {replyTarget && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, background: 'var(--surface-variant)', padding: '6px 10px', borderRadius: 8 }}>
            <span>Replying to <strong>{replyTarget.authorName}</strong>: {replyTarget.text.slice(0, 50)}</span>
            <button type="button" onClick={() => setReplyToId(undefined)} style={{ background: 'none', border: 'none' }}>
              <X size={14} />
            </button>
          </div>
        )}
        {imageUrl && (
          <div style={{ position: 'relative', width: 'fit-content' }}>
            <img src={imageUrl} alt="Preview" style={{ maxHeight: 120, borderRadius: 8 }} />
            <button
              type="button"
              onClick={() => setImageUrl(undefined)}
              style={{ position: 'absolute', top: 4, right: 4, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 999, padding: 3 }}
            >
              <X size={12} />
            </button>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
            <ImageIcon size={15} />
            <input type="file" accept="image/*" hidden onChange={handleImagePick} />
          </label>
          <input
            className="input"
            maxLength={300}
            placeholder="Write a quick memo (up to 300 chars)..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            <Send size={15} /> Post
          </button>
        </div>
      </form>
    </div>
  );
};
