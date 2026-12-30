# Product Requirements Document (PRD) — TogetherSpace

**Version:** 1.0.0  
**Platform:** iOS, Android, and Web (React Native / Expo SDK 54)  
**Backend:** Supabase (Auth, PostgreSQL + RLS, Storage, Realtime)

---

## 1. Problem Statement

Everyday personal organization and small-group coordination currently suffer from three gaps:

1. **App Fragmentation:** Users split their daily notes (Apple Notes/Keep), reminders (Todoist/Reminders), quick thoughts & photos (WhatsApp/iMessage), and shared lists (Notion/Teams) across 4–5 disconnected apps.
2. **The Gap Between Heavy Work Tools and Messy Group Chats:** Enterprise tools like Microsoft Teams or Slack are login-gated and overly complex for family, friends, or small teams, while group chats bury important reminders, notes, and photos under endless message scrollback.
3. **Forced Login & Offline Friction:** Most collaborative apps block users behind an account wall and fail without internet—even when they just want to jot down a personal note, reminder, or photo.

---

## 2. Product Vision

**TogetherSpace** is an offline-first, multi-space personal and collaborative workspace app. It combines the simplicity of a personal notes/reminders app with a Teams-style multi-workspace model so one user can maintain a private **Personal Space** alongside any number of **Shared Spaces** (`Family`, `Friends`, `Work`, `Couple`, `Other`).

Every core workflow—writing notes with checklists, scheduling recurring reminders, posting quick memos with photos, and saving images—works immediately **without logging in** and **without network access**, while seamlessly syncing to Supabase when signed in and online.

---

## 2. Target Users & Use Cases

| Persona | Primary Use Case |
| --- | --- |
| **Offline / Solo User** | Launches the app without an account to capture private notes, checklists, reminders, quick memos, and photos stored locally on-device. |
| **Family / Household** | Shares a `Family` space for chores, recurring reminders, shared grocery/shopping lists, and family photo albums. |
| **Work / Small Team** | Uses a `Work` space to assign tasks to members, share quick status memos with photo attachments, and keep project notes pinned. |
| **Friends / Couple** | Creates a `Friends` or `Couple` space via a 6-digit invite code to plan trips, share memories, and track wishlists. |

---

## 3. Core Product Principles

1. **Zero-Friction Start (Offline-First & Guest Mode)**  
   No forced login gate on launch. Users land directly in their **Personal Space**. Signing in is optional and unlocks multi-device backup and shared spaces, automatically adopting any existing guest personal data.
2. **One-Handed Thumb Ergonomics (Safari-Style Bottom Dock)**  
   Primary navigation tabs, space switching, universal space search, and contextual quick-add actions live at the bottom of the screen within thumb reach (`CustomTabBar`), hiding automatically when the keyboard opens.
3. **Calm, Human-Centered Liquid Glass UI**  
   Warm Linen & Terracotta (Light) and Warm Espresso (Dark) palettes with translucent Liquid Glass surfaces (`GlassSurface`, `AmbientBackdrop`) and subtle tactile haptics (`expo-haptics`).

---

## 4. Functional Requirements

### FR-1: Authentication, Guest Mode & Cloud Adoption
- **FR-1.1:** On launch, `SplashScreen` loads cached auth state and Supabase session. If unauthenticated, the app enters **Guest Mode** (`Personal Space`, `activeSpaceId = null`) directly into `MainTabs`.
- **FR-1.2:** Users may sign in or create an account via email/password (`LoginScreen`), or request a password reset email.
- **FR-1.3:** Upon first sign-in or sign-up, any locally created guest records (`authorId = 'local-guest'`) in Personal Space—including offline images—must be adopted under the authenticated user's ID and queued for Supabase upload (`adoptGuestPersonalData`).
- **FR-1.4:** Users can edit their display name (`SettingsScreen`) and sign out without losing local guest state capabilities.

### FR-2: Multi-Space Model & Membership (Teams-Style)
- **FR-2.1:** Every user has one **Personal Space** (`space_id = null`) and can create or join multiple **Shared Spaces**.
- **FR-2.2:** Creating a space (`CouplePairingScreen`) requires a name and a space type (`Couple`, `Family`, `Friends`, `Work`, `Other`), generates a unique 6-digit `invite_code`, and assigns the creator as `owner`.
- **FR-2.3:** Joining a space accepts a 6-digit invite code via the `join_space_by_code` RPC and adds the user to `space_members`.
- **FR-2.4:** Space switching (`CustomTabBar` bottom sheet or `YourSpacesScreen`) updates the active space across all stores immediately.
- **FR-2.5:** In `SettingsScreen`, space members can view the member list and copy the invite code; non-owners can leave a space; owners can regenerate the 6-digit invite code (`regenerate_space_invite_code` RPC) or remove members.

### FR-3: Home Overview & In-App Alerts
- **FR-3.1:** `HomeScreen` displays a greeting, current date, active space summary card (counts for Notes, open Reminders, Memos, Photos), and sync/offline status.
- **FR-3.2:** Displays an in-app overdue / due-today reminder alert banner when uncompleted reminders are due today or past due (guaranteeing visibility even in Expo Go where Android push notifications are restricted).
- **FR-3.3:** Surfaces **Up Next** reminders (tap to complete with haptic feedback), **Recent Notes**, and **Latest Memo** for the active space, plus pull-to-refresh.

### FR-4: Notes & Interactive Checklists
- **FR-4.1:** `NotesScreen` lists notes scoped to the active space, grouped into **Pinned** and **All** sections, with text search and category filtering (`Personal`, `Creative`, `Home`, `Travel`, `Work`, `Ideas`, `Other`).
- **FR-4.2:** Users can pin/unpin notes directly from cards or inside `NoteDetailScreen`.
- **FR-4.3:** `NoteDetailScreen` supports title, optional emoji tag, category selection, rich formatting snippets (`# Heading`, `## Subheading`, `**bold**`, `- bullet`), and an **Edit / Read** preview mode.
- **FR-4.4:** Notes support an embedded interactive **Checklist** (`checklist` JSONB array of `{ id, text, checked }`), with completion progress (`✓ done/total`) shown on note cards.

### FR-5: Reminders & Tasks
- **FR-5.1:** `ToDoScreen` displays a completion progress card, filters (`All`, `Mine`, `High`, `Completed`), and task list sorted by due date.
- **FR-5.2:** Creating or editing a reminder via bottom sheet supports title, optional notes, priority (`Low`, `Medium`, `High`), recurrence (`none`, `daily`, `weekly`, `monthly`), due date (`YYYY-MM-DD` / quick Today & Tomorrow chips / native picker), due/reminder time (`HH:MM`), and **Assign to Member** chips in shared spaces.
- **FR-5.3:** Completing a recurring reminder automatically creates the next occurrence with the computed next due date.
- **FR-5.4:** On native development/production builds, reminders with a future due date/time schedule local notifications via `expo-notifications`; in Expo Go (`storeClient` / `expo`) and Web, `notifications.ts` skips loading `expo-notifications` so no runtime error occurs.

### FR-6: Quick Memos Stream
- **FR-6.1:** `MemosScreen` provides a chronological chat-style memo feed scoped to the active space with real-time updates when signed in.
- **FR-6.2:** Users can post text memos (up to 300 characters), attach compressed photos (`memos` bucket), reply to an existing memo (`replyToId` with quoted preview), tap any memo to toggle emoji reactions (`❤️`, `👍`, `😂`, `🎉`, `🔥`, `🙏`), tap images for full-screen preview, and long-press their own memo to delete.

### FR-7: Memories Gallery
- **FR-7.1:** `GalleryScreen` displays photos in a 2-column grid with `All`, `Favorites`, and category filters (`House`, `Fashion`, `Food`, `Travel`, `Places`, `Nature`, `Events`, `Other`).
- **FR-7.2:** Uploading picks a photo via `expo-image-picker`, resizes/compresses it via `expo-image-manipulator`, persists a local copy on disk (`persistOfflineImage`), and opens a bottom-sheet composer for caption and category.
- **FR-7.3:** `UploadDetailScreen` provides full photo viewing, title/category/description editing, favorite toggling, author/date metadata, and deletion.

### FR-8: Shopping List & Wishlist (Space Tools)
- **FR-8.1:** Accessible from `SettingsScreen` ("Space Tools") and the Home Quick-Add bottom sheet (`ShoppingScreen`).
- **FR-8.2:** Shopping tab supports remaining vs. in-cart items, category filtering, quantity & unit (`pcs`, `kg`, `L`, etc.), check-off, and long-press deletion.
- **FR-8.3:** Wishlist tab (`WishlistDetailScreen`) supports title, price, category (including custom category), URL with HTML metadata auto-fill (`og:title`, `og:description`, price), external link opening, notes, and purchased status toggle.

### FR-9: Safari-Style Bottom Dock & Universal Search
- **FR-9.1:** `CustomTabBar` renders a floating bottom dock containing:
  - Upper slim capsule: Active Space switcher pill (`Personal` or Space name + sync indicator dot) + Universal Search trigger (`🔍`) + contextual `+` orb.
  - Lower 5-tab capsule: `Home`, `Notes`, `Tasks`, `Memos`, `Gallery`.
- **FR-9.2:** Universal Search opens a bottom sheet with a bottom-aligned text input searching across Notes, Reminders, Memos, and Photos in the active space, navigating directly to selected items.

---

## 5. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| **Offline Resilience** | All reads hydrate immediately from `AsyncStorage` caches (`@ts_cache_*`); failed mutations while signed in enqueue into `@ts_sync_queue_v1` and flush automatically on app foreground (`AppState`), fetch, or manual sync. |
| **Media Persistence** | Offline picked images are copied into app document storage (`expo-file-system`) before queueing so OS cache eviction does not break pending uploads. |
| **Data Security (RLS)** | All Supabase tables enforce Row Level Security (`is_space_member`, `shares_space_with`), and invite joins/regenerations run via `SECURITY DEFINER` RPCs. |
| **Cross-Platform** | Supports Android, iOS, and Web (`expo-status-bar`, `react-native-web`, safe-area insets, platform guards for `DateTimePicker` and `Notifications`). |
| **Type Safety** | Full TypeScript strict-mode compilation (`npx tsc --noEmit` exits `0`). |
| **Theming & Tactile UX** | Light/Dark theme persisted in `AsyncStorage` (`couples_app_theme`) with haptic feedback (`expo-haptics`) on primary interactions. |

---

## 6. Out of Scope / Future Enhancements

- Remote push notifications via Supabase Edge Functions / Expo Push Service (requires dev/production client build on Android SDK 53+).
- Native iOS/Android home-screen widgets for pinned notes or due-today reminders.
- Real-time collaborative text cursor / CRDT merging for simultaneous note edits.
- User avatar image upload UI (storage bucket `avatars` is provisioned in `supabase_schema.sql`).
