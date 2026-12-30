# TogetherSpace

**Offline-first personal and shared spaces for notes, reminders, quick memos, memories, and lists.**

TogetherSpace combines the calm simplicity of a personal notebook with a multi-space collaboration model. Every user starts immediately in a private **Personal Space**—no login required—and can create or join **Shared Spaces** (`Couple`, `Family`, `Friends`, `Work`, `Other`) using 6-digit invite codes.

---

## Platforms

| Platform | Location | Stack |
| --- | --- | --- |
| **Mobile (iOS & Android)** | Root (`/src`) | React Native, Expo SDK 54, TypeScript, Zustand |
| **Web (Tablet, Laptop, Desktop)** | [`web/`](web/README.md) | React 19, TypeScript, Vite, React Joyride |
| **Backend** | [`supabase_schema.sql`](supabase_schema.sql) | Supabase (Auth, PostgreSQL + RLS, Storage, Realtime) |

---

## Core Features

- **Zero-Friction Guest Mode & Cloud Sync**: Works offline-first on device (`AsyncStorage` on mobile, `localStorage` on web) and syncs to Supabase when signed in.
- **Multi-Space Collaboration**: Switch between **Personal Space** and **Shared Spaces** via 6-digit invite codes, with owner controls and member assignment.
- **Home Overview**: Greeting, space summary counts, overdue/due-today alerts, **Up Next** reminders, recent notes, and latest memo.
- **Notes & Interactive Checklists**: Pinned/All sections, search, category filters, Edit/Read preview mode, and embedded checklists.
- **Reminders & Tasks**: Priority levels (`Low`, `Medium`, `High`), recurring schedules (`daily`, `weekly`, `monthly`), due dates/times, and member assignment.
- **Quick Memos**: Short-form stream (up to 300 chars) with photo attachments, quoted replies, and emoji reactions.
- **Memories Gallery**: Categorized photo grid, favorites, captions, and detail viewer.
- **Shopping & Wishlist**: Quantity/unit tracking, in-cart toggles, and wishlist items with price, URL, and purchased status.

---

## Getting Started

### Mobile App (Expo)

```bash
npm install
cp .env.example .env   # Add your Supabase URL and anon key
npx expo start
```

### Web App (`web/`)

```bash
cd web
npm install
npm run dev
```

See [web/README.md](web/README.md) for web-specific environment variables and build instructions.

---

## Documentation

- [Product Requirements Document (PRD)](docs/PRD.md)
- [System Architecture & Data Specification](docs/ARCHITECTURE.md)
- [Backend Setup Guide](docs/BACKEND.md)
- [Web App README](web/README.md)
