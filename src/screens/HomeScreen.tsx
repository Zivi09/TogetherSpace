import React, { useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, AppTour, Avatar, GlassSurface } from '../components';
import { readJson, writeJson } from '../lib/storage';
import { hapticSuccess } from '../lib/haptics';
import { saveWidgetSnapshot } from '../lib/widgetSnapshot';
import { useAuthStore } from '../stores/authStore';
import { useTodosStore } from '../stores/todosStore';
import { useNotesStore } from '../stores/notesStore';
import { useUploadsStore } from '../stores/uploadsStore';
import { useMemosStore } from '../stores/memosStore';
import { LOCAL_GUEST_ID } from '../lib/storage';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function HomeScreen({ navigation }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { user, isGuest, space, activeSpaceId, pendingSyncCount, syncNow, refreshAuth } =
    useAuthStore();
  const { todos, fetchTodos, updateTodo } = useTodosStore();
  const { notes, fetchNotes } = useNotesStore();
  const { uploads, fetchUploads } = useUploadsStore();
  const { memos, fetchMemos } = useMemosStore();

  const [refreshing, setRefreshing] = React.useState(false);
  const [tourVisible, setTourVisible] = React.useState(false);

  useEffect(() => {
    readJson<boolean>('@ts_app_tour_seen_v1', false).then((seen) => {
      if (!seen) setTourVisible(true);
    });
  }, []);

  const finishTour = async () => {
    setTourVisible(false);
    await writeJson('@ts_app_tour_seen_v1', true);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchTodos(activeSpaceId),
        fetchNotes(activeSpaceId),
        fetchUploads(activeSpaceId),
        fetchMemos(activeSpaceId),
        isGuest ? Promise.resolve() : refreshAuth(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [activeSpaceId, isGuest]);

  useEffect(() => {
    onRefresh();
  }, [activeSpaceId]);

  useEffect(() => {
    saveWidgetSnapshot(space ? space.name : 'Personal Space', notes, todos);
  }, [space, notes, todos]);

  const todayIso = getTodayIso();
  const { overdueCount, dueTodayCount } = useMemo(() => {
    let overdue = 0;
    let dueToday = 0;
    for (const t of todos) {
      if (t.completed || !t.dueDate) continue;
      const d = t.dueDate.slice(0, 10);
      if (d < todayIso) overdue++;
      else if (d === todayIso) dueToday++;
    }
    return { overdueCount: overdue, dueTodayCount: dueToday };
  }, [todos, todayIso]);

  const urgentTodos = todos.filter((t) => !t.completed).slice(0, 3);
  const pendingTodosCount = todos.filter((t) => !t.completed).length;
  const recentNotes = notes.slice(0, 2);
  const latestMemo = memos.length > 0 ? memos[memos.length - 1] : null;

  const firstName = user?.name?.split(' ')[0];
  const greetingLine = firstName ? `${getGreeting()}, ${firstName}` : getGreeting();
  const spaceLabel = space ? space.name : 'Personal Space';
  const currentUserId = user?.id || LOCAL_GUEST_ID;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 52), paddingBottom: 155 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>
              {getFormattedDate()}
            </Text>
            <Text style={[styles.greeting, { color: colors.text }]}>{greetingLine}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              onPress={() => setTourVisible(true)}
              style={[styles.tourPill, { backgroundColor: colors.surfaceVariant }]}
              hitSlop={6}
            >
              <Ionicons name="compass-outline" size={16} color={colors.primary} />
              <Text style={[styles.tourPillText, { color: colors.text }]}>Tour</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Settings')} hitSlop={8}>
              <Avatar user={user} size={42} showBorder={false} />
            </Pressable>
          </View>
        </View>

        <GlassSurface borderRadius={26} style={styles.heroCard} contentStyle={styles.heroInner}>
          <View style={styles.heroTopRow}>
            <Pressable
              onPress={() => navigation.navigate('YourSpaces')}
              style={styles.heroSpaceBtn}
            >
              <View style={[styles.heroIconBadge, { backgroundColor: colors.primaryLight }]}>
                <Ionicons
                  name={space ? 'people-outline' : 'person-outline'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.heroSpaceTitle, { color: colors.text }]} numberOfLines={1}>
                  {spaceLabel}
                </Text>
                <Text style={[styles.heroSpaceSub, { color: colors.textSecondary }]}>
                  {isGuest
                    ? 'Private on this device · Tap to switch or sign in'
                    : space
                    ? `${space.type} · ${space.members?.length || 1} member${
                        (space.members?.length || 1) === 1 ? '' : 's'
                      }`
                    : 'Private · Cloud sync enabled'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />

          <View style={styles.quietStatsRow}>
            <Pressable onPress={() => navigation.navigate('Notes')} style={styles.quietStat}>
              <Text style={[styles.quietStatNum, { color: colors.text }]}>{notes.length}</Text>
              <Text style={[styles.quietStatLabel, { color: colors.textSecondary }]}>Notes</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('ToDo')} style={styles.quietStat}>
              <Text style={[styles.quietStatNum, { color: colors.text }]}>{pendingTodosCount}</Text>
              <Text style={[styles.quietStatLabel, { color: colors.textSecondary }]}>Reminders</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Memos')} style={styles.quietStat}>
              <Text style={[styles.quietStatNum, { color: colors.text }]}>{memos.length}</Text>
              <Text style={[styles.quietStatLabel, { color: colors.textSecondary }]}>Memos</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Gallery')} style={styles.quietStat}>
              <Text style={[styles.quietStatNum, { color: colors.text }]}>{uploads.length}</Text>
              <Text style={[styles.quietStatLabel, { color: colors.textSecondary }]}>Photos</Text>
            </Pressable>
          </View>

          {(isGuest || pendingSyncCount > 0) && (
            <Pressable
              onPress={() => (isGuest ? navigation.navigate('Login') : syncNow())}
              style={[styles.subtleSyncRow, { backgroundColor: colors.surfaceVariant }]}
            >
              <Ionicons
                name={isGuest ? 'cloud-offline-outline' : 'sync-outline'}
                size={15}
                color={isGuest ? colors.textSecondary : colors.warning}
              />
              <Text style={[styles.subtleSyncText, { color: colors.textSecondary }]}>
                {isGuest
                  ? 'Sign in anytime to back up & share spaces'
                  : `${pendingSyncCount} change(s) waiting to sync · Tap to retry`}
              </Text>
            </Pressable>
          )}
        </GlassSurface>

        {/* In-App Due / Overdue Reminder Alert Banner */}
        {(overdueCount > 0 || dueTodayCount > 0) && (
          <Pressable
            onPress={() => navigation.navigate('ToDo')}
            style={[
              styles.alertBanner,
              {
                backgroundColor:
                  overdueCount > 0 ? colors.error + '14' : colors.primaryLight,
                borderColor: overdueCount > 0 ? colors.error + '45' : colors.primary + '45',
              },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={18}
              color={overdueCount > 0 ? colors.error : colors.primary}
            />
            <Text
              style={[
                styles.alertText,
                { color: overdueCount > 0 ? colors.error : colors.primary },
              ]}
            >
              {overdueCount > 0
                ? `${overdueCount} overdue${dueTodayCount > 0 ? ` · ${dueTodayCount} due today` : ''}`
                : `${dueTodayCount} reminder${dueTodayCount === 1 ? '' : 's'} due today`}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={overdueCount > 0 ? colors.error : colors.primary}
            />
          </Pressable>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Up Next</Text>
          <Pressable onPress={() => navigation.navigate('ToDo')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>All reminders</Text>
          </Pressable>
        </View>

        <View style={styles.sectionBody}>
          {urgentTodos.length > 0 ? (
            urgentTodos.map((t) => {
              const isOverdue = t.dueDate && t.dueDate.slice(0, 10) < todayIso;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    hapticSuccess();
                    updateTodo(t.id, {
                      completed: true,
                      completedBy: currentUserId,
                      completedAt: new Date().toISOString(),
                    });
                  }}
                  style={[
                    styles.reminderRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.checkCircle,
                      {
                        borderColor: isOverdue
                          ? colors.error
                          : t.priority === 'High'
                          ? colors.primary
                          : colors.textSecondary,
                      },
                    ]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.reminderTitle, { color: colors.text }]} numberOfLines={1}>
                      {t.title}
                    </Text>
                    {t.dueDate ? (
                      <Text
                        style={[
                          styles.reminderMeta,
                          { color: isOverdue ? colors.error : colors.textSecondary },
                        ]}
                      >
                        {isOverdue ? 'Overdue · ' : ''}
                        {t.dueDate}
                        {t.dueTime ? ` at ${t.dueTime}` : ''}
                        {t.recurrence && t.recurrence !== 'none' ? ` · ↻ ${t.recurrence}` : ''}
                      </Text>
                    ) : null}
                  </View>
                  {t.priority === 'High' && (
                    <View style={[styles.priorityPill, { backgroundColor: colors.primaryLight }]}>
                      <Text style={[styles.priorityPillText, { color: colors.primary }]}>Focus</Text>
                    </View>
                  )}
                </Pressable>
              );
            })
          ) : (
            <Pressable
              onPress={() => navigation.navigate('ToDo', { openAdd: Date.now() })}
              style={[
                styles.calmEmptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.calmEmptyText, { color: colors.textSecondary }]}>
                All caught up. Tap to add a reminder.
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Notes</Text>
          <Pressable onPress={() => navigation.navigate('Notes')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>All notes</Text>
          </Pressable>
        </View>

        <View style={styles.sectionBody}>
          {recentNotes.length > 0 ? (
            recentNotes.map((n) => (
              <Pressable
                key={n.id}
                onPress={() => navigation.navigate('NoteDetail', { note: n })}
                style={[
                  styles.noteRowCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.noteRowHeader}>
                  <Text style={[styles.noteRowTitle, { color: colors.text }]} numberOfLines={1}>
                    {n.emoji ? `${n.emoji} ` : ''}
                    {n.title}
                  </Text>
                  <Text style={[styles.noteRowTag, { color: colors.textSecondary }]}>
                    {n.category || 'Personal'}
                  </Text>
                </View>
                {n.content ? (
                  <Text
                    style={[styles.noteRowBody, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {n.content}
                  </Text>
                ) : null}
              </Pressable>
            ))
          ) : (
            <Pressable
              onPress={() => navigation.navigate('NoteDetail', {})}
              style={[
                styles.calmEmptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.calmEmptyText, { color: colors.textSecondary }]}>
                Capture a thought or plan — tap to write a note.
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Latest Memo</Text>
          <Pressable onPress={() => navigation.navigate('Memos')}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>Open stream</Text>
          </Pressable>
        </View>

        <View style={styles.sectionBody}>
          {latestMemo ? (
            <Pressable
              onPress={() => navigation.navigate('Memos')}
              style={[
                styles.noteRowCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.noteRowHeader}>
                <Text style={[styles.memoAuthor, { color: colors.primary }]}>
                  {latestMemo.author?.name?.split(' ')[0] ||
                    (latestMemo.authorId === currentUserId ? 'You' : 'Member')}
                </Text>
                <Text style={[styles.noteRowTag, { color: colors.textSecondary }]}>
                  {new Date(latestMemo.created).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <Text style={[styles.noteRowBody, { color: colors.text }]} numberOfLines={3}>
                {latestMemo.content || (latestMemo.imageUrl ? 'Shared a photo' : '')}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => navigation.navigate('Memos', { focusInput: Date.now() })}
              style={[
                styles.calmEmptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.calmEmptyText, { color: colors.textSecondary }]}>
                Leave a quick memo for yourself or your space.
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
      <AppTour visible={tourVisible} onFinish={finishTour} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
    gap: 12,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  tourPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
  },
  tourPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  greeting: { fontSize: 27, fontWeight: '800', letterSpacing: -0.4 },
  heroCard: { marginBottom: 18 },
  heroInner: { padding: 18 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center' },
  heroSpaceBtn: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  heroIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSpaceTitle: { fontSize: 17, fontWeight: '700' },
  heroSpaceSub: { fontSize: 12, marginTop: 2 },
  heroDivider: { height: 1, marginVertical: 14 },
  quietStatsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  quietStat: { alignItems: 'center', flex: 1 },
  quietStatNum: { fontSize: 20, fontWeight: '800' },
  quietStatLabel: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  subtleSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    marginTop: 14,
  },
  subtleSyncText: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 22,
  },
  alertText: { flex: 1, fontSize: 13, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  seeAll: { fontSize: 13, fontWeight: '600' },
  sectionBody: { gap: 10, marginBottom: 24 },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
  },
  reminderTitle: { fontSize: 15, fontWeight: '600' },
  reminderMeta: { fontSize: 12, marginTop: 2 },
  priorityPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  priorityPillText: { fontSize: 11, fontWeight: '700' },
  noteRowCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  noteRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    gap: 8,
  },
  noteRowTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  noteRowTag: { fontSize: 12, fontWeight: '500' },
  noteRowBody: { fontSize: 14, lineHeight: 20 },
  memoAuthor: { fontSize: 13, fontWeight: '700' },
  calmEmptyCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  calmEmptyText: { fontSize: 13, fontWeight: '500' },
});
