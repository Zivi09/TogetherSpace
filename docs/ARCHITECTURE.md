# System Architecture & Technical Specification — TogetherSpace

## 1. High-Level Architecture

TogetherSpace uses a **local-first, optimistic Zustand state layer** backed by `AsyncStorage` and `expo-file-system` for offline persistence, synchronized asynchronously with **Supabase** (Auth, PostgreSQL + RLS, Storage, Realtime).

```text
+-------------------------------------------------------------------+
|                       React Native / Expo UI                      |
|  RootNavigator -> MainTabs (CustomTabBar Dock) + Detail Screens   |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                     Zustand Domain Stores                         |
|  authStore | notesStore | todosStore | memosStore |               |
|  shoppingStore | wishlistStore | uploadsStore                     |
+-------------------------------------------------------------------+
         |                                           |
         v (Optimistic / Offline)                    v (Online + Authed)
+----------------------------------+    +---------------------------+
|         Local Persistence        |    |       Supabase Cloud      |
| - AsyncStorage (@ts_cache_*)     |    | - Auth (session & users)  |
| - Sync Queue (@ts_sync_queue_v1) |<-->| - Postgres + RLS + RPCs   |
| - FileSystem (media/uploads/...) |    | - Storage buckets         |
| - Local Notifications (native)   |    | - Realtime CDC channels   |
+----------------------------------+    +---------------------------+
```

---

## 2. Directory & Module Map

| Path | Responsibility |
| --- | --- |
| [App.tsx](file:///C:/Users/Ziven/couples-app/App.tsx) | Root `ThemeProvider`, `StatusBar`, and `RootNavigator`. |
| [src/navigation/RootNavigator.tsx](file:///C:/Users/Ziven/couples-app/src/navigation/RootNavigator.tsx) | `SplashScreen` gate -> `Main` (`MainTabs`) + stack screens (`NoteDetail`, `UploadDetail`, `Shopping`, `WishlistDetail`, `Settings`, `YourSpaces`, `Pairing`, `Login` modal). |
| [src/components/CustomTabBar.tsx](file:///C:/Users/Ziven/couples-app/src/components/CustomTabBar.tsx) | Safari-style Liquid Glass bottom dock, Space Switcher sheet, Universal Space Search sheet, and Quick-Add sheet. |
| [src/components/GlassSurface.tsx](file:///C:/Users/Ziven/couples-app/src/components/GlassSurface.tsx) | Translucent Liquid Glass container using `expo-linear-gradient`, specular rim highlight, and hairline borders. |
| [src/components/AmbientBackdrop.tsx](file:///C:/Users/Ziven/couples-app/src/components/AmbientBackdrop.tsx) | Soft ambient color orbs behind screens for glass refraction depth. |
| [src/theme/colors.ts](file:///C:/Users/Ziven/couples-app/src/theme/colors.ts) | Light (Linen & Terracotta) and Dark (Espresso Twilight) design tokens. |
| [src/lib/supabase.ts](file:///C:/Users/Ziven/couples-app/src/lib/supabase.ts) | Supabase JS client configured with `AsyncStorage` session persistence. |
| [src/lib/storage.ts](file:///C:/Users/Ziven/couples-app/src/lib/storage.ts) | RFC4122 UUID v4 generator (`generateUUID`), `LOCAL_GUEST_ID`, JSON cache helpers (`cacheKey`, `readJson`, `writeJson`). |
| [src/lib/syncQueue.ts](file:///C:/Users/Ziven/couples-app/src/lib/syncQueue.ts) | Persistent offline mutation queue (`enqueueSync`, `flushSyncQueue`), Supabase Storage uploader (`uploadFileToSupabase`), and guest data adopter (`adoptGuestPersonalData`). |
| [src/lib/mediaStorage.ts](file:///C:/Users/Ziven/couples-app/src/lib/mediaStorage.ts) | Copies offline picked images into `expo-file-system` document storage (`persistOfflineImage`). |
| [src/lib/notifications.ts](file:///C:/Users/Ziven/couples-app/src/lib/notifications.ts) | Expo Go-safe lazy `expo-notifications` scheduler/canceler for reminder due dates/times. |
| [src/lib/haptics.ts](file:///C:/Users/Ziven/couples-app/src/lib/haptics.ts) | Safe wrapper around `expo-haptics` (`hapticSelection`, `hapticLight`, `hapticMedium`, `hapticSuccess`). |
| [src/stores/*](file:///C:/Users/Ziven/couples-app/src/stores/authStore.ts) | Domain state stores with offline cache hydration, optimistic updates, sync queuing, and Realtime subscriptions. |

---

## 3. Navigation Topology

```text
Root Stack (RootNavigator)
├── Main (Bottom Tabs via CustomTabBar)
│   ├── Home       -> HomeScreen
│   ├── Notes      -> NotesScreen
│   ├── ToDo       -> ToDoScreen
│   ├── Memos      -> MemosScreen
│   └── Gallery    -> GalleryScreen
├── NoteDetail     -> NoteDetailScreen
├── UploadDetail   -> UploadDetailScreen
├── Shopping       -> ShoppingScreen
├── WishlistDetail -> WishlistDetailScreen
├── Settings       -> SettingsScreen
├── YourSpaces     -> YourSpacesScreen
├── Pairing        -> CouplePairingScreen
└── Login (modal)  -> LoginScreen
```

- **No Login Wall:** `SplashScreen` calls `useAuthStore.loadAuth()`. Whether a Supabase session exists or not (guest mode), `RootNavigator` mounts `Main` immediately.
- **Keyboard Behavior:** `CustomTabBar` listens to `keyboardDidShow`/`keyboardDidHide` on native platforms and hides itself while typing so chat/form inputs remain unobstructed.

---

## 4. Offline-First & Sync Queue Lifecycle

1. **Client-Generated UUIDs:** Every offline record is created with `generateUUID()` so primary keys are already valid Postgres `UUID`s before reaching the server.
2. **Read Path (`fetch*`):**
   - Immediately reads `@ts_cache_<entity>_<spaceId|personal>` and renders cached data.
   - If authenticated, flushes `@ts_sync_queue_v1`, queries Supabase, filters out locally pending deletes, overlays any still-pending local upserts, and updates the cache.
3. **Write Path (`add*`, `update*`, `delete*`):**
   - Updates Zustand state and `AsyncStorage` cache immediately (optimistic UI).
   - For media (`uploads`, `memos`, `shopping`, `wishlist`), `persistOfflineImage` copies the compressed image to persistent app documents first.
   - If unauthenticated (Guest Mode), changes remain in local Personal Space cache.
   - If authenticated, attempts Supabase mutation; on error (e.g., offline), appends/coalesces the operation in `@ts_sync_queue_v1`.
4. **Automatic Flush Triggers:**
   - App returning to foreground (`AppState` `'active'` listener in `authStore.ts`)
   - Store `fetch*` calls
   - Manual **"Sync Pending Changes"** action in `SettingsScreen` / `HomeScreen`
5. **Guest Adoption (`adoptGuestPersonalData`):**
   - On sign-in (`loadAuth`), scans Personal Space caches for items with `authorId === 'local-guest'`, reassigns them to `session.user.id`, enqueues upserts (including local images), and flushes to Supabase.

---

## 5. Supabase Schema & Security Model

Defined idempotently in [supabase_schema.sql](file:///C:/Users/Ziven/couples-app/supabase_schema.sql):

### Tables
- `public.users` (`id`, `name`, `email`, `avatar_url`, `space_id`, `created_at`, `updated_at`)
- `public.spaces` (`id`, `name`, `invite_code`, `owner_id`, `type`, `created_at`)
- `public.space_members` (`space_id`, `user_id`, `role`, `joined_at`)
- `public.notes` (`id`, `space_id`, `author_id`, `title`, `content`, `checklist`, `category`, `emoji`, `is_pinned`, `last_edited_by`, `created_at`, `updated_at`)
- `public.todos` (`id`, `space_id`, `author_id`, `title`, `description`, `completed`, `due_date`, `due_time`, `reminder_time`, `recurrence`, `priority`, `category`, `assigned_to`, `completed_by`, `completed_at`, `created_at`, `updated_at`)
- `public.memos` (`id`, `space_id`, `author_id`, `content`, `image_url`, `reply_to_id`, `reactions`, `created_at`)
- `public.shopping_items` (`id`, `space_id`, `author_id`, `name`, `quantity`, `unit`, `checked`, `category`, `notes`, `image_url`, `created_at`, `updated_at`)
- `public.wishlist_items` (`id`, `space_id`, `author_id`, `title`, `image_url`, `price`, `url`, `description`, `category`, `favorited`, `purchased`, `created_at`, `updated_at`)
- `public.uploads` (`id`, `space_id`, `author_id`, `image_url`, `title`, `description`, `category`, `favorited`, `created_at`, `updated_at`)

### Security Functions & RPCs (`SECURITY DEFINER`)
- `public.is_space_member(test_space_id UUID)` — returns `true` if `auth.uid()` is in `space_members` or owns the space.
- `public.shares_space_with(target_user_id UUID)` — allows reading profile info of fellow space members regardless of which active space they currently have selected.
- `public.join_space_by_code(code TEXT)` — validates invite code, inserts membership, updates active space, and returns the `spaces` row without exposing all spaces to public `SELECT`.
- `public.regenerate_space_invite_code(target_space_id UUID)` — owner-only RPC generating a new 6-digit invite code.

### Storage Buckets & Realtime
- **Public Storage Buckets:** `uploads`, `memos`, `shopping`, `wishlist`, `avatars` (authenticated upload, owner-folder delete via `(storage.foldername(name))[1]`).
- **Realtime:** `supabase_realtime` publication enabled for `notes`, `todos`, `memos`, `shopping_items`, `wishlist_items`, and `uploads`.
