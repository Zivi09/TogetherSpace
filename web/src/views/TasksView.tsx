import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Repeat, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Priority, Recurrence } from '../types';

type TaskFilter = 'All' | 'Mine' | 'High' | 'Completed';

export const TasksView: React.FC = () => {
  const { reminders, addReminder, toggleReminder, deleteReminder, activeSpace, activeSpaceId, userId } = useApp();
  const [filter, setFilter] = useState<TaskFilter>('All');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueTime, setDueTime] = useState('');
  const [assignedToId, setAssignedToId] = useState('');

  const completedCount = reminders.filter((r) => r.completed).length;
  const pct = reminders.length ? Math.round((completedCount / reminders.length) * 100) : 0;

  const filtered = useMemo(() => {
    return reminders
      .filter((r) => {
        if (filter === 'Completed') return r.completed;
        if (r.completed) return false;
        if (filter === 'High') return r.priority === 'High';
        if (filter === 'Mine') return !r.assignedToId || r.assignedToId === userId;
        return true;
      })
      .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  }, [reminders, filter, userId]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const member = activeSpace?.members.find((m) => m.id === assignedToId);
    addReminder({
      spaceId: activeSpaceId,
      title: title.trim(),
      priority,
      recurrence,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      completed: false,
      assignedToId: member?.id,
      assignedToName: member?.name,
    });
    setTitle('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 28 }}>Reminders & Tasks</h1>
        <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Keep track of what’s due, set gentle recurring habits, and assign tasks in shared spaces.
        </p>
      </div>

      {/* Progress Card */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 8 }}>
            <span style={{ fontWeight: 600 }}>Space Progress</span>
            <span style={{ color: 'var(--text-secondary)' }}>{completedCount} of {reminders.length} done ({pct}%)</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-variant)', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--sage)', transition: 'width 0.25s' }} />
          </div>
        </div>
      </div>

      {/* Composer */}
      <form className="card" onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: '1 1 240px' }}
            placeholder="Add a reminder or task..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            <Plus size={16} /> Add Task
          </button>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="select" style={{ width: 'auto' }} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            <option value="Low">Low priority</option>
            <option value="Medium">Medium priority</option>
            <option value="High">High priority</option>
          </select>
          <select className="select" style={{ width: 'auto' }} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>
            <option value="none">One-time</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <input className="input" style={{ width: 'auto' }} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <input className="input" style={{ width: 'auto' }} type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
          {activeSpace && (
            <select className="select" style={{ width: 'auto' }} value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
              <option value="">Unassigned</option>
              {activeSpace.members.map((m) => (
                <option key={m.id} value={m.id}>Assign: {m.name}</option>
              ))}
            </select>
          )}
        </div>
      </form>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {(['All', 'Mine', 'High', 'Completed'] as TaskFilter[]).map((f) => (
          <button key={f} className={`pill ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            No tasks in this view.
          </div>
        ) : (
          filtered.map((r) => (
            <div
              key={r.id}
              className="card"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 16px' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <button
                  onClick={() => toggleReminder(r.id)}
                  style={{ background: 'none', border: 'none', padding: 0, marginTop: 2 }}
                  aria-label="Toggle task"
                >
                  {r.completed ? <CheckCircle2 size={20} color="var(--sage)" /> : <Circle size={20} color="var(--primary)" />}
                </button>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 500, textDecoration: r.completed ? 'line-through' : 'none', color: r.completed ? 'var(--text-secondary)' : 'var(--text)' }}>
                    {r.title}
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    <span className="space-badge">{r.priority}</span>
                    {r.dueDate && <span>{r.dueDate}{r.dueTime ? ` · ${r.dueTime}` : ''}</span>}
                    {r.recurrence !== 'none' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Repeat size={12} /> {r.recurrence}
                      </span>
                    )}
                    {r.assignedToName && <span>For {r.assignedToName}</span>}
                  </div>
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => deleteReminder(r.id)} aria-label="Delete task">
                <Trash2 size={14} color="var(--error)" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
