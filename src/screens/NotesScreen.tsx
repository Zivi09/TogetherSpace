import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Pressable,
  TextInput,
  Dimensions,
  Modal,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Button, EmptyState, Input, LoadingSpinner } from '../components';
import { hapticSelection, hapticSuccess } from '../lib/haptics';
import { verifyNotePin } from '../lib/noteLock';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { NOTE_CATEGORIES } from '../config/constants';
import type { Note } from '../types';

const { width } = Dimensions.get('window');

export function NotesScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const { activeSpaceId } = useAuthStore();
  const { notes, loading, fetchNotes, updateNote, subscribe } = useNotesStore();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [unlockTarget, setUnlockTarget] = useState<Note | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    fetchNotes(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId);
  }, [activeSpaceId]);

  const folders = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => {
      if (n.folder?.trim()) set.add(n.folder.trim());
    });
    return ['All', 'Unfiled', ...Array.from(set).sort()];
  }, [notes]);

  const sortedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        const matchCategory = selectedCategory === 'All' || n.category === selectedCategory;
        const matchFolder =
          selectedFolder === 'All'
            ? true
            : selectedFolder === 'Unfiled'
            ? !n.folder?.trim()
            : n.folder?.trim() === selectedFolder;
        const matchSearch =
          !q ||
          n.title.toLowerCase().includes(q) ||
          (!n.isLocked && n.content.toLowerCase().includes(q));
        return matchCategory && matchFolder && matchSearch;
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [notes, search, selectedCategory, selectedFolder]);

  const handleOpenNote = (note: Note) => {
    if (note.isLocked) {
      setPinInput('');
      setPinError('');
      setUnlockTarget(note);
      return;
    }
    navigation.navigate('NoteDetail', { note });
  };

  const handleVerifyPin = async () => {
    if (!unlockTarget) return;
    const ok = await verifyNotePin(pinInput);
    if (!ok) {
      setPinError('Incorrect PIN');
      return;
    }
    hapticSuccess();
    const target = unlockTarget;
    setUnlockTarget(null);
    setPinInput('');
    navigation.navigate('NoteDetail', { note: target });
  };

  const renderNoteCard = ({ item: note }: { item: Note }) => {
    return (
      <Pressable
        onPress={() => handleOpenNote(note)}
        onLongPress={() => updateNote(note.id, { isPinned: !note.isPinned })}
        style={styles.cardWrap}
      >
        <View
          style={[
            styles.noteCard,
            {
              backgroundColor: note.isPinned
                ? isDark
                  ? '#26201D'
                  : '#FDF9F6'
                : colors.surface,
              borderColor: note.isPinned ? colors.primary + '55' : colors.border,
              borderWidth: 1,
            },
          ]}
        >
          <View style={styles.cardTop}>
            <Text style={[styles.badgeText, { color: colors.textSecondary }]} numberOfLines={1}>
              {note.folder ? `📁 ${note.folder}` : note.category || 'Other'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {note.isLocked && (
                <Ionicons name="lock-closed" size={14} color={colors.primary} />
              )}
              <Pressable
                onPress={() => {
                  hapticSelection();
                  updateNote(note.id, { isPinned: !note.isPinned });
                }}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name={note.isPinned ? 'pin' : 'pin-outline'}
                  size={16}
                  color={note.isPinned ? colors.primary : colors.textSecondary}
                  style={note.isPinned ? styles.pinIcon : undefined}
                />
              </Pressable>
            </View>
          </View>

          <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={2}>
            {note.emoji ? `${note.emoji} ` : ''}
            {note.title}
          </Text>

          <Text style={[styles.noteSnippet, { color: colors.textSecondary }]} numberOfLines={3}>
            {note.isLocked
              ? 'Locked note · Tap to unlock'
              : note.checklist && note.checklist.length > 0
              ? `✓ ${note.checklist.filter((c) => c.checked).length}/${note.checklist.length} items${
                  note.content ? ` · ${note.content}` : ''
                }`
              : note.content || 'Tap to write...'}
          </Text>

          <View style={styles.cardBottom}>
            <Text style={[styles.noteDate, { color: colors.textSecondary }]}>
              {new Date(note.updated || note.created).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </Text>
            {note.pendingSync && (
              <View style={[styles.syncDot, { backgroundColor: colors.warning }]} />
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  if (loading && notes.length === 0) return <LoadingSpinner />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <FlatList
        data={sortedFiltered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        renderItem={renderNoteCard}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 52), paddingBottom: 155 },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Notes</Text>
              <Text style={[styles.headerCount, { color: colors.textSecondary }]}>
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </Text>
            </View>

            <View
              style={[
                styles.searchContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Feather name="search" size={16} color={colors.textSecondary} />
              <TextInput
                placeholder="Filter notes..."
                value={search}
                onChangeText={setSearch}
                style={[styles.searchInput, { color: colors.text }]}
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            {folders.length > 2 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.folderBar}
              >
                {folders.map((folder) => (
                  <Pressable
                    key={folder}
                    onPress={() => {
                      hapticSelection();
                      setSelectedFolder(folder);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor:
                          selectedFolder === folder ? colors.sage : colors.surface,
                        borderColor:
                          selectedFolder === folder ? colors.sage : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: selectedFolder === folder ? '#fff' : colors.textSecondary },
                      ]}
                    >
                      {folder === 'All' || folder === 'Unfiled' ? folder : `📁 ${folder}`}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterBar}
            >
              {['All', ...NOTE_CATEGORIES].map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor:
                        selectedCategory === cat ? colors.primary : colors.surface,
                      borderColor:
                        selectedCategory === cat ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: selectedCategory === cat ? '#fff' : colors.textSecondary },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            emoji="📝"
            title="No notes yet"
            subtitle="Capture thoughts, folders, and locked notes — works offline too."
            actionLabel="Write a Note"
            onAction={() => navigation.navigate('NoteDetail', {})}
          />
        }
      />

      {/* Unlock Locked Note Modal */}
      <Modal
        visible={Boolean(unlockTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setUnlockTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setUnlockTarget(null)} />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Unlock Note</Text>
            <Input
              label="Enter 4-Digit PIN"
              value={pinInput}
              onChangeText={(t) => {
                setPinError('');
                setPinInput(t.replace(/\D/g, '').slice(0, 4));
              }}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              error={pinError}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button
                title="Cancel"
                onPress={() => setUnlockTarget(null)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button title="Unlock" onPress={handleVerifyPin} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  columnWrapper: { gap: 12, marginBottom: 12 },
  cardWrap: { width: (width - 52) / 2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  headerCount: { fontSize: 13, fontWeight: '600' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15 },
  folderBar: { marginBottom: 8 },
  filterBar: { marginBottom: 20 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    marginRight: 8,
    borderWidth: 1,
  },
  filterChipText: { fontSize: 13, fontWeight: '600' },
  noteCard: {
    borderRadius: 22,
    padding: 15,
    minHeight: 154,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '600', flex: 1 },
  pinIcon: { transform: [{ rotate: '45deg' }] },
  noteTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6, lineHeight: 21 },
  noteSnippet: { fontSize: 13, lineHeight: 18, marginBottom: 12, flex: 1 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteDate: { fontSize: 11, fontWeight: '500' },
  syncDot: { width: 6, height: 6, borderRadius: 3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20,18,16,0.42)', justifyContent: 'flex-end' },
  modalCard: { padding: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 14 },
});
