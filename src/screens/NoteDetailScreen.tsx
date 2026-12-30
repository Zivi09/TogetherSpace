import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput, Modal } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Input, Button } from '../components';
import { hapticLight, hapticSelection, hapticSuccess } from '../lib/haptics';
import { getNotePin, setNotePin } from '../lib/noteLock';
import { useAuthStore } from '../stores/authStore';
import { useNotesStore } from '../stores/notesStore';
import { NOTE_CATEGORIES } from '../config/constants';
import { generateUUID, LOCAL_GUEST_ID } from '../lib/storage';
import type { Note, NoteChecklistItem } from '../types';

const EMOJI_PICKS = ['📝', '💡', '🏠', '✈️', '💼', '❤️', '📌', '🎉'];

export function NoteDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { user, activeSpaceId } = useAuthStore();
  const { notes, addNote, updateNote, deleteNote } = useNotesStore();
  const existing = route.params?.note as Note | undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [content, setContent] = useState(existing?.content ?? '');
  const [checklist, setChecklist] = useState<NoteChecklistItem[]>(existing?.checklist ?? []);
  const [newCheckText, setNewCheckText] = useState('');
  const [category, setCategory] = useState(existing?.category ?? NOTE_CATEGORIES[0]);
  const [folder, setFolder] = useState(existing?.folder ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '');
  const [isPinned, setIsPinned] = useState(existing?.isPinned ?? false);
  const [isLocked, setIsLocked] = useState(Boolean(existing?.isLocked));
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const existingFolders = useMemo(() => {
    const s = new Set<string>();
    notes.forEach((n) => {
      if (n.folder?.trim()) s.add(n.folder.trim());
    });
    return Array.from(s).sort();
  }, [notes]);

  const handleToggleLock = async () => {
    hapticSelection();
    if (!isLocked) {
      const pin = await getNotePin();
      if (!pin) {
        setNewPin('');
        setPinModalVisible(true);
        return;
      }
    }
    setIsLocked(!isLocked);
  };

  const handleSaveNewPin = async () => {
    if (newPin.trim().length !== 4) {
      Alert.alert('PIN required', 'Please enter a 4-digit PIN.');
      return;
    }
    await setNotePin(newPin.trim());
    setPinModalVisible(false);
    setIsLocked(true);
    hapticSuccess();
  };

  useEffect(() => {
    navigation.setOptions({
      title: existing ? 'Edit Note' : 'New Note',
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginRight: 8 }}>
          <Pressable
            onPress={() => {
              hapticSelection();
              setPreviewMode((p) => !p);
            }}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14 }}>
              {previewMode ? 'Edit' : 'Read'}
            </Text>
          </Pressable>
          {existing && (
            <Pressable
              onPress={() => {
                Alert.alert('Delete note', 'Are you sure you want to delete this note?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await deleteNote(existing.id);
                      navigation.goBack();
                    },
                  },
                ]);
              }}
            >
              <Text style={{ color: colors.error, fontWeight: '700' }}>Delete</Text>
            </Pressable>
          )}
        </View>
      ),
    });
  }, [existing, previewMode]);

  const appendFormat = (snippet: string) => {
    hapticLight();
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const addChecklistItem = () => {
    const t = newCheckText.trim();
    if (!t) return;
    hapticLight();
    setChecklist((prev) => [...prev, { id: generateUUID(), text: t, checked: false }]);
    setNewCheckText('');
  };

  const toggleChecklistItem = (id: string) => {
    hapticSelection();
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const removeChecklistItem = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  const save = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a title for your note.');
      return;
    }
    setSaving(true);
    try {
      const authorId = user?.id || LOCAL_GUEST_ID;
      if (existing) {
        await updateNote(existing.id, {
          title: title.trim(),
          content,
          checklist,
          category,
          folder: folder.trim() || undefined,
          emoji: emoji || undefined,
          isPinned,
          isLocked,
          lastEditedBy: authorId,
        });
      } else {
        await addNote({
          spaceId: activeSpaceId ?? null,
          title: title.trim(),
          content,
          checklist,
          category,
          folder: folder.trim() || undefined,
          emoji: emoji || undefined,
          isPinned,
          isLocked,
          authorId,
        });
      }
      hapticSuccess();
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const renderFormattedLine = (line: string, index: number) => {
    if (line.startsWith('# ')) {
      return (
        <Text key={index} style={[styles.mdH1, { color: colors.text }]}>
          {line.slice(2)}
        </Text>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <Text key={index} style={[styles.mdH2, { color: colors.text }]}>
          {line.slice(3)}
        </Text>
      );
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <Text key={index} style={[styles.mdBullet, { color: colors.text }]}>
          •  {line.slice(2)}
        </Text>
      );
    }
    // Render inline **bold** segments
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <Text key={index} style={[styles.mdBody, { color: colors.text }]}>
        {parts.map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <Text key={i} style={{ fontWeight: '800' }}>
              {part.slice(2, -2)}
            </Text>
          ) : (
            part
          )
        )}
      </Text>
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {previewMode ? (
        <View>
          <Text style={[styles.previewTitle, { color: colors.text }]}>
            {emoji ? `${emoji} ` : ''}
            {title || 'Untitled'}
          </Text>
          <Text style={[styles.previewCategory, { color: colors.primary }]}>{category}</Text>
          <View style={styles.previewBody}>
            {(content || '').split('\n').map(renderFormattedLine)}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.topActions}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
              {EMOJI_PICKS.map((e) => (
                <Pressable
                  key={e}
                  onPress={() => {
                    hapticSelection();
                    setEmoji(emoji === e ? '' : e);
                  }}
                  style={[
                    styles.emojiBtn,
                    {
                      backgroundColor: emoji === e ? colors.primaryLight : colors.surface,
                      borderColor: emoji === e ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 18 }}>{e}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              onPress={handleToggleLock}
              style={[
                styles.pinToggle,
                {
                  backgroundColor: isLocked ? colors.primaryLight : colors.surface,
                  borderColor: isLocked ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons
                name={isLocked ? 'lock-closed' : 'lock-open-outline'}
                size={16}
                color={isLocked ? colors.primary : colors.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                hapticSelection();
                setIsPinned(!isPinned);
              }}
              style={[
                styles.pinToggle,
                {
                  backgroundColor: isPinned ? colors.primaryLight : colors.surface,
                  borderColor: isPinned ? colors.primary : colors.border,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={isPinned ? 'pin' : 'pin-outline'}
                size={18}
                color={isPinned ? colors.primary : colors.textSecondary}
              />
              <Text
                style={{
                  color: isPinned ? colors.primary : colors.textSecondary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {isPinned ? 'Pinned' : 'Pin'}
              </Text>
            </Pressable>
          </View>

          <Input label="Title" value={title} onChangeText={setTitle} placeholder="Note title" />

          <Input
            label="Folder (Optional)"
            value={folder}
            onChangeText={setFolder}
            placeholder="e.g. Work, Travel, Receipts"
          />
          {existingFolders.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.formatRow}>
              {existingFolders.map((f) => (
                <Pressable
                  key={f}
                  onPress={() => {
                    hapticSelection();
                    setFolder(folder === f ? '' : f);
                  }}
                  style={[
                    styles.formatBtn,
                    {
                      backgroundColor: folder === f ? colors.sage : colors.surface,
                      borderColor: folder === f ? colors.sage : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.formatBtnText,
                      { color: folder === f ? '#fff' : colors.text },
                    ]}
                  >
                    📁 {f}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
          <View style={styles.categories}>
            {NOTE_CATEGORIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => {
                  hapticSelection();
                  setCategory(c);
                }}
                style={[
                  styles.catBtn,
                  {
                    backgroundColor: category === c ? colors.primary : colors.surface,
                    borderColor: category === c ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: category === c ? colors.white : colors.text,
                    fontWeight: '600',
                  }}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Formatting</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.formatRow}>
            <Pressable
              onPress={() => appendFormat('# Heading')}
              style={[styles.formatBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.formatBtnText, { color: colors.text }]}>H1</Text>
            </Pressable>
            <Pressable
              onPress={() => appendFormat('## Subheading')}
              style={[styles.formatBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.formatBtnText, { color: colors.text }]}>H2</Text>
            </Pressable>
            <Pressable
              onPress={() => appendFormat('**bold text**')}
              style={[styles.formatBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.formatBtnText, { color: colors.text, fontWeight: '800' }]}>B</Text>
            </Pressable>
            <Pressable
              onPress={() => appendFormat('- Bullet item')}
              style={[styles.formatBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.formatBtnText, { color: colors.text }]}>• List</Text>
            </Pressable>
          </ScrollView>

          <Input
            label="Content"
            value={content}
            onChangeText={setContent}
            placeholder="Write your note (supports # headings, **bold**, - bullets)..."
            multiline
            numberOfLines={8}
            style={{ minHeight: 140, textAlignVertical: 'top' }}
          />
        </>
      )}

      {/* Interactive Checklist Section (works in both Edit & Read mode) */}
      <Text style={[styles.label, { color: colors.textSecondary, marginTop: 6 }]}>Checklist</Text>
      <View style={styles.checklistBox}>
        {checklist.map((item) => (
          <View
            key={item.id}
            style={[
              styles.checkItemRow,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable onPress={() => toggleChecklistItem(item.id)} hitSlop={8}>
              <Ionicons
                name={item.checked ? 'checkbox' : 'square-outline'}
                size={22}
                color={item.checked ? colors.sage : colors.textSecondary}
              />
            </Pressable>
            <Text
              style={[
                styles.checkItemText,
                { color: colors.text },
                item.checked && { textDecorationLine: 'line-through', opacity: 0.55 },
              ]}
            >
              {item.text}
            </Text>
            {!previewMode && (
              <Pressable onPress={() => removeChecklistItem(item.id)} hitSlop={8}>
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        ))}

        {!previewMode && (
          <View style={styles.addCheckRow}>
            <TextInput
              value={newCheckText}
              onChangeText={setNewCheckText}
              placeholder="Add checklist item..."
              placeholderTextColor={colors.textSecondary}
              onSubmitEditing={addChecklistItem}
              style={[
                styles.addCheckInput,
                {
                  backgroundColor: colors.surfaceVariant,
                  color: colors.text,
                  borderColor: colors.border,
                },
              ]}
            />
            <Pressable
              onPress={addChecklistItem}
              style={[styles.addCheckBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </Pressable>
          </View>
        )}
      </View>

      {existing?.author?.name ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Created by {existing.author.name}
          {existing.editor?.name ? ` • Last edited by ${existing.editor.name}` : ''}
        </Text>
      ) : null}

      <Button
        title={saving ? 'Saving...' : 'Save Note'}
        onPress={save}
        disabled={saving}
        style={styles.save}
      />

      <Modal
        visible={pinModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPinModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPinModalVisible(false)} />
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Set 4-Digit Note PIN</Text>
            <Input
              label="PIN"
              value={newPin}
              onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button
                title="Cancel"
                onPress={() => setPinModalVisible(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button title="Save PIN" onPress={handleSaveNewPin} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  emojiBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: { marginBottom: 8, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  formatRow: { flexDirection: 'row', marginBottom: 14 },
  formatBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 8,
  },
  formatBtnText: { fontSize: 13, fontWeight: '600' },
  checklistBox: { gap: 8, marginBottom: 14 },
  checkItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  checkItemText: { flex: 1, fontSize: 15, fontWeight: '500' },
  addCheckRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addCheckInput: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  addCheckBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewTitle: { fontSize: 26, fontWeight: '800', marginBottom: 4 },
  previewCategory: { fontSize: 13, fontWeight: '700', marginBottom: 18 },
  previewBody: { gap: 8, marginBottom: 20 },
  mdH1: { fontSize: 22, fontWeight: '800', marginTop: 8 },
  mdH2: { fontSize: 18, fontWeight: '700', marginTop: 6 },
  mdBullet: { fontSize: 15, lineHeight: 22, paddingLeft: 6 },
  mdBody: { fontSize: 15, lineHeight: 22 },
  meta: { fontSize: 12, marginTop: 4, marginBottom: 8 },
  save: { marginTop: 12, marginBottom: 32 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20,18,16,0.42)', justifyContent: 'flex-end' },
  modalCard: { padding: 20, paddingBottom: 32, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 14 },
});
