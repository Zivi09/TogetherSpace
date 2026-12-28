import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  GalleryPhoto,
  Memo,
  Note,
  Reminder,
  ShoppingItem,
  Space,
  SpaceType,
  WishlistItem,
} from '../types';
import { supabase } from '../lib/supabase';

interface AppData {
  spaces: Space[];
  notes: Note[];
  reminders: Reminder[];
  memos: Memo[];
  photos: GalleryPhoto[];
  shopping: ShoppingItem[];
  wishlist: WishlistItem[];
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  userId: string;
  displayName: string;
  email: string | null;
  isGuest: boolean;
  updateDisplayName: (name: string) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;

  spaces: Space[];
  activeSpaceId: string | null;
  activeSpace: Space | null;
  setActiveSpaceId: (id: string | null) => void;
  createSpace: (name: string, type: SpaceType) => Space;
  joinSpaceByCode: (code: string) => { ok: boolean; message: string };
  leaveSpace: (spaceId: string) => void;
  regenerateInviteCode: (spaceId: string) => void;

  notes: Note[];
  allNotes: Note[];
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'authorId' | 'authorName'>) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  reminders: Reminder[];
  allReminders: Reminder[];
  addReminder: (rem: Omit<Reminder, 'id' | 'createdAt' | 'authorId'>) => void;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;

  memos: Memo[];
  allMemos: Memo[];
  addMemo: (text: string, imageUrl?: string, replyToId?: string) => void;
  toggleMemoReaction: (memoId: string, emoji: string) => void;
  deleteMemo: (id: string) => void;

  photos: GalleryPhoto[];
  allPhotos: GalleryPhoto[];
  addPhoto: (photo: Omit<GalleryPhoto, 'id' | 'createdAt' | 'authorId' | 'authorName'>) => void;
  updatePhoto: (id: string, patch: Partial<GalleryPhoto>) => void;
  deletePhoto: (id: string) => void;

  shopping: ShoppingItem[];
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'createdAt'>) => void;
  toggleShoppingItem: (id: string) => void;
  deleteShoppingItem: (id: string) => void;

  wishlist: WishlistItem[];
  addWishlistItem: (item: Omit<WishlistItem, 'id' | 'createdAt'>) => void;
  updateWishlistItem: (id: string, patch: Partial<WishlistItem>) => void;
  deleteWishlistItem: (id: string) => void;
}

const STORAGE_KEY = 'togetherspace_data_v1';
const THEME_KEY = 'togetherspace_theme';
const USER_KEY = 'togetherspace_user_v1';

const todayStr = () => new Date().toISOString().slice(0, 10);
const tomorrowStr = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const INITIAL_DATA: AppData = {
  spaces: [
    {
      id: 'space-home-demo',
      name: 'Our Little Home',
      type: 'Couple',
      inviteCode: '482910',
      members: [
        { id: 'local-guest', name: 'You', role: 'owner' },
        { id: 'partner-demo', name: 'Sam', role: 'member' },
      ],
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
  ],
  notes: [
    {
      id: 'note-1',
      spaceId: null,
      title: 'Sunday Morning Reset',
      emoji: '☕',
      category: 'Personal',
      content:
        '# Quiet Sunday\nKeep the morning slow before the week starts.\n- Water the monstera & pothos\n- **Read 20 pages** before checking phone\n- Prep overnight oats for Monday',
      pinned: true,
      checklist: [
        { id: 'c1', text: 'Water plants on the windowsill', checked: true },
        { id: 'c2', text: 'Fresh sheets & laundry', checked: false },
        { id: 'c3', text: 'Plan meals for the week', checked: false },
      ],
      authorId: 'local-guest',
      authorName: 'You',
      updatedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'note-2',
      spaceId: 'space-home-demo',
      title: 'Autumn Weekend Cabin Ideas',
      emoji: '🍂',
      category: 'Travel',
      content:
        '## Places to check\nLooking for somewhere with a wood stove and walking trails.\n- Lake District cottage\n- Cotswolds stone barn\n- **Bring:** film camera, board games, wool blankets',
      pinned: true,
      checklist: [
        { id: 'c4', text: 'Compare train times', checked: true },
        { id: 'c5', text: 'Check pet-friendly listings', checked: false },
      ],
      authorId: 'partner-demo',
      authorName: 'Sam',
      updatedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  reminders: [
    {
      id: 'rem-1',
      spaceId: null,
      title: 'Pick up film roll from the lab',
      notes: '35mm Kodak Gold',
      priority: 'High',
      recurrence: 'none',
      dueDate: todayStr(),
      dueTime: '17:30',
      completed: false,
      authorId: 'local-guest',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rem-2',
      spaceId: null,
      title: 'Evening walk without headphones',
      priority: 'Medium',
      recurrence: 'daily',
      dueDate: tomorrowStr(),
      dueTime: '19:00',
      completed: false,
      authorId: 'local-guest',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rem-3',
      spaceId: 'space-home-demo',
      title: 'Farmers market for sourdough & honey',
      priority: 'Medium',
      recurrence: 'weekly',
      dueDate: todayStr(),
      dueTime: '10:00',
      completed: false,
      assignedToId: 'partner-demo',
      assignedToName: 'Sam',
      authorId: 'local-guest',
      createdAt: new Date().toISOString(),
    },
  ],
  memos: [
    {
      id: 'memo-1',
      spaceId: null,
      text: 'Note to self: the corner bakery has warm cardamom buns after 8:30am.',
      reactions: [{ emoji: '❤️', users: ['local-guest'] }],
      authorId: 'local-guest',
      authorName: 'You',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'memo-2',
      spaceId: 'space-home-demo',
      text: 'Left the spare keys in the ceramic bowl by the front door!',
      reactions: [{ emoji: '👍', users: ['partner-demo'] }],
      authorId: 'partner-demo',
      authorName: 'Sam',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
  ],
  photos: [
    {
      id: 'photo-1',
      spaceId: null,
      url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
      title: 'Morning Pour-Over',
      description: 'Quiet light on the kitchen table.',
      category: 'Food',
      favorite: true,
      authorId: 'local-guest',
      authorName: 'You',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'photo-2',
      spaceId: 'space-home-demo',
      url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
      title: 'Living Room Corner',
      description: 'Finally found the right linen curtains.',
      category: 'House',
      favorite: true,
      authorId: 'partner-demo',
      authorName: 'Sam',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  shopping: [
    {
      id: 'shop-1',
      spaceId: null,
      name: 'Oat milk (barista)',
      category: 'Pantry',
      quantity: 2,
      unit: 'cartons',
      inCart: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'shop-2',
      spaceId: 'space-home-demo',
      name: 'Heirloom tomatoes',
      category: 'Produce',
      quantity: 4,
      unit: 'pcs',
      inCart: false,
      createdAt: new Date().toISOString(),
    },
  ],
  wishlist: [
    {
      id: 'wish-1',
      spaceId: null,
      title: 'Linen Tablecloth — Oatmeal',
      price: '$68',
      category: 'Home',
      url: 'https://example.com',
      notes: 'For Sunday dinners',
      purchased: false,
      createdAt: new Date().toISOString(),
    },
  ],
};

const AppContext = createContext<AppContextValue | null>(null);

function computeNextDueDate(current: string | undefined, recurrence: Reminder['recurrence']): string {
  const base = current ? new Date(`${current}T00:00:00`) : new Date();
  if (recurrence === 'daily') base.setDate(base.getDate() + 1);
  if (recurrence === 'weekly') base.setDate(base.getDate() + 7);
  if (recurrence === 'monthly') base.setMonth(base.getMonth() + 1);
  return base.toISOString().slice(0, 10);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [user, setUser] = useState<{ id: string; name: string; email: string | null }>(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { id: 'local-guest', name: 'You', email: null };
  });

  const [data, setData] = useState<AppData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_DATA;
  });

  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const u = sessionData.session?.user;
      if (u) {
        setUser({
          id: u.id,
          name: (u.user_metadata?.display_name as string) || u.email?.split('@')[0] || 'You',
          email: u.email ?? null,
        });
      }
    });
  }, []);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const updateDisplayName = (name: string) => {
    setUser((prev) => ({ ...prev, name: name.trim() || 'You' }));
  };

  const signIn = async (email: string, password: string): Promise<string | null> => {
    if (!supabase) {
      setUser({ id: 'local-signed-in', name: email.split('@')[0] || 'You', email });
      return null;
    }
    const { data: res, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    if (res.user) {
      setUser({
        id: res.user.id,
        name: (res.user.user_metadata?.display_name as string) || email.split('@')[0] || 'You',
        email: res.user.email ?? email,
      });
    }
    return null;
  };

  const signUp = async (email: string, password: string, name: string): Promise<string | null> => {
    if (!supabase) {
      setUser({ id: 'local-signed-in', name: name.trim() || email.split('@')[0], email });
      return null;
    }
    const { data: res, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name.trim() || email.split('@')[0] } },
    });
    if (error) return error.message;
    if (res.user) {
      setUser({
        id: res.user.id,
        name: name.trim() || email.split('@')[0],
        email: res.user.email ?? email,
      });
    }
    return null;
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser({ id: 'local-guest', name: 'You', email: null });
  };

  const activeSpace = useMemo(
    () => data.spaces.find((s) => s.id === activeSpaceId) ?? null,
    [data.spaces, activeSpaceId]
  );

  const createSpace = (name: string, type: SpaceType): Space => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const newSpace: Space = {
      id: `space-${uid()}`,
      name: name.trim(),
      type,
      inviteCode: code,
      members: [{ id: user.id, name: user.name, role: 'owner' }],
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, spaces: [...prev.spaces, newSpace] }));
    setActiveSpaceId(newSpace.id);
    return newSpace;
  };

  const joinSpaceByCode = (code: string) => {
    const clean = code.trim();
    if (!/^\d{6}$/.test(clean)) {
      return { ok: false, message: 'Enter a valid 6-digit invite code.' };
    }
    const existing = data.spaces.find((s) => s.inviteCode === clean);
    if (existing) {
      setActiveSpaceId(existing.id);
      return { ok: true, message: `Switched to ${existing.name}.` };
    }
    const joined: Space = {
      id: `space-${uid()}`,
      name: `Shared Space #${clean.slice(0, 3)}`,
      type: 'Friends',
      inviteCode: clean,
      members: [{ id: user.id, name: user.name, role: 'member' }],
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, spaces: [...prev.spaces, joined] }));
    setActiveSpaceId(joined.id);
    return { ok: true, message: `Joined ${joined.name}.` };
  };

  const leaveSpace = (spaceId: string) => {
    setData((prev) => ({
      ...prev,
      spaces: prev.spaces.filter((s) => s.id !== spaceId),
    }));
    if (activeSpaceId === spaceId) setActiveSpaceId(null);
  };

  const regenerateInviteCode = (spaceId: string) => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setData((prev) => ({
      ...prev,
      spaces: prev.spaces.map((s) => (s.id === spaceId ? { ...s, inviteCode: code } : s)),
    }));
  };

  // Space-scoped collections
  const notes = useMemo(
    () => data.notes.filter((n) => n.spaceId === activeSpaceId),
    [data.notes, activeSpaceId]
  );
  const reminders = useMemo(
    () => data.reminders.filter((r) => r.spaceId === activeSpaceId),
    [data.reminders, activeSpaceId]
  );
  const memos = useMemo(
    () => data.memos.filter((m) => m.spaceId === activeSpaceId),
    [data.memos, activeSpaceId]
  );
  const photos = useMemo(
    () => data.photos.filter((p) => p.spaceId === activeSpaceId),
    [data.photos, activeSpaceId]
  );
  const shopping = useMemo(
    () => data.shopping.filter((s) => s.spaceId === activeSpaceId),
    [data.shopping, activeSpaceId]
  );
  const wishlist = useMemo(
    () => data.wishlist.filter((w) => w.spaceId === activeSpaceId),
    [data.wishlist, activeSpaceId]
  );

  const addNote: AppContextValue['addNote'] = (note) => {
    const now = new Date().toISOString();
    const created: Note = {
      ...note,
      id: `note-${uid()}`,
      authorId: user.id,
      authorName: user.name,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({ ...prev, notes: [created, ...prev.notes] }));
    return created;
  };

  const updateNote: AppContextValue['updateNote'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
  };

  const deleteNote = (id: string) => {
    setData((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
  };

  const addReminder: AppContextValue['addReminder'] = (rem) => {
    const created: Reminder = {
      ...rem,
      id: `rem-${uid()}`,
      authorId: user.id,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, reminders: [created, ...prev.reminders] }));
  };

  const updateReminder: AppContextValue['updateReminder'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const toggleReminder = (id: string) => {
    setData((prev) => {
      const target = prev.reminders.find((r) => r.id === id);
      if (!target) return prev;
      const nextCompleted = !target.completed;
      const updated = prev.reminders.map((r) =>
        r.id === id ? { ...r, completed: nextCompleted } : r
      );
      if (nextCompleted && target.recurrence !== 'none') {
        const nextOcc: Reminder = {
          ...target,
          id: `rem-${uid()}`,
          completed: false,
          dueDate: computeNextDueDate(target.dueDate, target.recurrence),
          createdAt: new Date().toISOString(),
        };
        return { ...prev, reminders: [nextOcc, ...updated] };
      }
      return { ...prev, reminders: updated };
    });
  };

  const deleteReminder = (id: string) => {
    setData((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
  };

  const addMemo: AppContextValue['addMemo'] = (text, imageUrl, replyToId) => {
    const created: Memo = {
      id: `memo-${uid()}`,
      spaceId: activeSpaceId,
      text: text.slice(0, 300),
      imageUrl,
      replyToId,
      reactions: [],
      authorId: user.id,
      authorName: user.name,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, memos: [...prev.memos, created] }));
  };

  const toggleMemoReaction = (memoId: string, emoji: string) => {
    setData((prev) => ({
      ...prev,
      memos: prev.memos.map((m) => {
        if (m.id !== memoId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (!existing) {
          return { ...m, reactions: [...m.reactions, { emoji, users: [user.id] }] };
        }
        const hasUser = existing.users.includes(user.id);
        const nextUsers = hasUser
          ? existing.users.filter((u) => u !== user.id)
          : [...existing.users, user.id];
        const nextReactions =
          nextUsers.length === 0
            ? m.reactions.filter((r) => r.emoji !== emoji)
            : m.reactions.map((r) => (r.emoji === emoji ? { ...r, users: nextUsers } : r));
        return { ...m, reactions: nextReactions };
      }),
    }));
  };

  const deleteMemo = (id: string) => {
    setData((prev) => ({ ...prev, memos: prev.memos.filter((m) => m.id !== id) }));
  };

  const addPhoto: AppContextValue['addPhoto'] = (photo) => {
    const created: GalleryPhoto = {
      ...photo,
      id: `photo-${uid()}`,
      authorId: user.id,
      authorName: user.name,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, photos: [created, ...prev.photos] }));
  };

  const updatePhoto: AppContextValue['updatePhoto'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      photos: prev.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deletePhoto = (id: string) => {
    setData((prev) => ({ ...prev, photos: prev.photos.filter((p) => p.id !== id) }));
  };

  const addShoppingItem: AppContextValue['addShoppingItem'] = (item) => {
    const created: ShoppingItem = {
      ...item,
      id: `shop-${uid()}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, shopping: [created, ...prev.shopping] }));
  };

  const toggleShoppingItem = (id: string) => {
    setData((prev) => ({
      ...prev,
      shopping: prev.shopping.map((s) => (s.id === id ? { ...s, inCart: !s.inCart } : s)),
    }));
  };

  const deleteShoppingItem = (id: string) => {
    setData((prev) => ({ ...prev, shopping: prev.shopping.filter((s) => s.id !== id) }));
  };

  const addWishlistItem: AppContextValue['addWishlistItem'] = (item) => {
    const created: WishlistItem = {
      ...item,
      id: `wish-${uid()}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, wishlist: [created, ...prev.wishlist] }));
  };

  const updateWishlistItem: AppContextValue['updateWishlistItem'] = (id, patch) => {
    setData((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const deleteWishlistItem = (id: string) => {
    setData((prev) => ({ ...prev, wishlist: prev.wishlist.filter((w) => w.id !== id) }));
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        userId: user.id,
        displayName: user.name,
        email: user.email,
        isGuest: user.id === 'local-guest',
        updateDisplayName,
        signIn,
        signUp,
        signOut,
        spaces: data.spaces,
        activeSpaceId,
        activeSpace,
        setActiveSpaceId,
        createSpace,
        joinSpaceByCode,
        leaveSpace,
        regenerateInviteCode,
        notes,
        allNotes: data.notes,
        addNote,
        updateNote,
        deleteNote,
        reminders,
        allReminders: data.reminders,
        addReminder,
        updateReminder,
        toggleReminder,
        deleteReminder,
        memos,
        allMemos: data.memos,
        addMemo,
        toggleMemoReaction,
        deleteMemo,
        photos,
        allPhotos: data.photos,
        addPhoto,
        updatePhoto,
        deletePhoto,
        shopping,
        addShoppingItem,
        toggleShoppingItem,
        deleteShoppingItem,
        wishlist,
        addWishlistItem,
        updateWishlistItem,
        deleteWishlistItem,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
