export type SpaceType = 'Couple' | 'Family' | 'Friends' | 'Work' | 'Other';

export interface SpaceMember {
  id: string;
  name: string;
  role: 'owner' | 'member';
}

export interface Space {
  id: string;
  name: string;
  type: SpaceType;
  inviteCode: string;
  members: SpaceMember[];
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export type NoteCategory = 'Personal' | 'Creative' | 'Home' | 'Travel' | 'Work' | 'Ideas' | 'Other';

export interface Note {
  id: string;
  spaceId: string | null;
  title: string;
  emoji?: string;
  category: NoteCategory;
  content: string;
  pinned: boolean;
  checklist: ChecklistItem[];
  authorId: string;
  authorName: string;
  updatedAt: string;
  createdAt: string;
}

export type Priority = 'Low' | 'Medium' | 'High';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Reminder {
  id: string;
  spaceId: string | null;
  title: string;
  notes?: string;
  priority: Priority;
  recurrence: Recurrence;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  completed: boolean;
  assignedToId?: string;
  assignedToName?: string;
  authorId: string;
  createdAt: string;
}

export interface MemoReaction {
  emoji: string;
  users: string[];
}

export interface Memo {
  id: string;
  spaceId: string | null;
  text: string;
  imageUrl?: string;
  replyToId?: string;
  reactions: MemoReaction[];
  authorId: string;
  authorName: string;
  createdAt: string;
}

export type PhotoCategory =
  | 'House'
  | 'Fashion'
  | 'Food'
  | 'Travel'
  | 'Places'
  | 'Nature'
  | 'Events'
  | 'Other';

export interface GalleryPhoto {
  id: string;
  spaceId: string | null;
  url: string;
  title: string;
  description?: string;
  category: PhotoCategory;
  favorite: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface ShoppingItem {
  id: string;
  spaceId: string | null;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  inCart: boolean;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  spaceId: string | null;
  title: string;
  price?: string;
  category: string;
  url?: string;
  notes?: string;
  purchased: boolean;
  createdAt: string;
}

export type NavTab =
  | 'home'
  | 'notes'
  | 'tasks'
  | 'memos'
  | 'gallery'
  | 'shopping'
  | 'settings';
