# TogetherSpace Web

Responsive web application for **TogetherSpace**, designed for **tablet, laptop, and desktop** browsers. Built with **React 19, TypeScript, Vite**, and **React Joyride**.

---

## Features

- **Warm Linen & Warm Espresso Themes**: Calm, human-centered light and dark palettes with `Fraunces` serif headings and `Inter` body typography.
- **All Spaces Dashboard**: View reminders, notes, and memos across **Personal Space** and all **Shared Spaces** at once, or toggle to focus on a single space.
- **Universal Search (`Ctrl K` / `Cmd K`)**: Instantly search notes, tasks, quick memos, and gallery photos in the active space.
- **Offline-First Guest Mode**: Works immediately with `localStorage` persistence and starter data; optional Supabase Auth (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) for cloud sync.
- **Interactive Guided Tour**: Powered by `react-joyride`, with first-visit auto-launch and replay triggers in the sidebar (**Take a Tour**) and Settings (**Start Demo**).
- **Full Feature Parity**: Notes & Checklists, Reminders & Tasks (with recurrence), Quick Memos (with replies & reactions), Memories Gallery, Shopping & Wishlist, and Space Management.

---

## Scripts

```bash
# Start local dev server (http://localhost:5173)
npm run dev

# Type-check and build for production
npm run build

# Preview production build
npm run preview
```

---

## Environment Variables (Optional)

Create `web/.env` if connecting to Supabase:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Without these variables, the app runs cleanly in **Guest Mode** using browser `localStorage`.
