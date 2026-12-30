import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Image,
  Modal,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Avatar, EmptyState } from '../components';
import { hapticLight, hapticSelection } from '../lib/haptics';
import { markMemosSeen } from '../lib/unreadMemos';
import { useAuthStore } from '../stores/authStore';
import { useMemosStore } from '../stores/memosStore';
import { MEMO_MAX_LENGTH, MEMO_REACTIONS } from '../config/constants';
import { LOCAL_GUEST_ID } from '../lib/storage';
import type { Memo } from '../types';

export function MemosScreen({ route }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { user, activeSpaceId, space } = useAuthStore();
  const { memos, fetchMemos, addMemo, deleteMemo, toggleReaction, subscribe } = useMemosStore();
  const [content, setContent] = useState('');
  const [attachedUri, setAttachedUri] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Memo | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [reactingMemoId, setReactingMemoId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    fetchMemos(activeSpaceId);
  }, [activeSpaceId]);

  useEffect(() => {
    if (memos.length > 0) {
      markMemosSeen(activeSpaceId, memos[memos.length - 1].created);
    }
  }, [memos, activeSpaceId]);

  useEffect(() => {
    return subscribe(activeSpaceId, () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
  }, [activeSpaceId]);

  useEffect(() => {
    if (route.params?.focusInput) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [route.params?.focusInput]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const s1 = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const s2 = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const currentUserId = user?.id || LOCAL_GUEST_ID;

  const pickAttachment = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to attach an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const manipulated = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 1080 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    setAttachedUri(manipulated.uri);
  };

  const send = async () => {
    const text = content.trim();
    if (!text && !attachedUri) return;
    setSending(true);
    hapticLight();
    try {
      await addMemo(
        {
          spaceId: activeSpaceId ?? null,
          content: text.slice(0, MEMO_MAX_LENGTH),
          replyToId: replyTo?.id ?? null,
          authorId: currentUserId,
        },
        attachedUri
          ? { uri: attachedUri, type: 'image/jpeg', name: `memo_${Date.now()}.jpg` }
          : undefined
      );
      setContent('');
      setAttachedUri(null);
      setReplyTo(null);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to send memo');
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = (item: Memo) => {
    if (item.authorId !== currentUserId) return;
    Alert.alert('Delete memo', 'Remove this memo?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMemo(item.id) },
    ]);
  };

  const renderMemo = ({ item }: { item: Memo }) => {
    const isMe = item.authorId === currentUserId;
    const author = item.author ?? (isMe ? user : undefined);
    const parentMemo = item.replyToId
      ? memos.find((m) => m.id === item.replyToId)
      : undefined;

    const reactionEntries = Object.values(item.reactions || {}).reduce<Record<string, number>>(
      (acc, emoji) => {
        acc[emoji] = (acc[emoji] || 0) + 1;
        return acc;
      },
      {}
    );

    return (
      <View style={[styles.memoRow, isMe ? styles.memoRowMe : styles.memoRowThem]}>
        {!isMe && (
          <Avatar user={author ?? null} size={30} showBorder={false} style={styles.memoAvatar} />
        )}
        <View style={styles.memoContentWrap}>
          {!isMe && (
            <Text style={[styles.senderName, { color: colors.textSecondary }]}>
              {author?.name?.split(' ')[0] ?? 'Member'}
            </Text>
          )}

          {parentMemo && (
            <View
              style={[
                styles.replyQuote,
                { backgroundColor: colors.surfaceVariant, borderLeftColor: colors.primary },
                isMe && { alignSelf: 'flex-end' },
              ]}
            >
              <Text style={[styles.replyQuoteText, { color: colors.textSecondary }]} numberOfLines={1}>
                {parentMemo.content || 'Photo'}
              </Text>
            </View>
          )}

          <Pressable
            onPress={() => {
              hapticSelection();
              setReactingMemoId(reactingMemoId === item.id ? null : item.id);
            }}
            onLongPress={() => confirmDelete(item)}
            style={[
              styles.bubble,
              isMe
                ? { backgroundColor: colors.primary, borderBottomRightRadius: 6 }
                : {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1,
                    borderBottomLeftRadius: 6,
                  },
            ]}
          >
            {item.imageUrl ? (
              <Pressable onPress={() => setPreviewImage(item.imageUrl!)}>
                <Image source={{ uri: item.imageUrl }} style={styles.memoImage} />
              </Pressable>
            ) : null}
            {item.content ? (
              <Text style={[styles.memoText, { color: isMe ? '#FFFFFF' : colors.text }]}>
                {item.content}
              </Text>
            ) : null}
          </Pressable>

          {reactingMemoId === item.id && (
            <View
              style={[
                styles.reactionBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isMe && { alignSelf: 'flex-end' },
              ]}
            >
              {MEMO_REACTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    hapticLight();
                    toggleReaction(item.id, currentUserId, emoji);
                    setReactingMemoId(null);
                  }}
                  style={styles.reactionOption}
                >
                  <Text style={{ fontSize: 17 }}>{emoji}</Text>
                </Pressable>
              ))}
              <View style={[styles.actionSep, { backgroundColor: colors.border }]} />
              <Pressable
                onPress={() => {
                  setReplyTo(item);
                  setReactingMemoId(null);
                  setTimeout(() => inputRef.current?.focus(), 100);
                }}
                style={styles.replyActionBtn}
              >
                <Ionicons name="arrow-undo-outline" size={16} color={colors.primary} />
              </Pressable>
            </View>
          )}

          <View style={[styles.bubbleFooter, isMe && { alignSelf: 'flex-end' }]}>
            {Object.entries(reactionEntries).map(([emoji, count]) => (
              <Pressable
                key={emoji}
                onPress={() => {
                  hapticLight();
                  toggleReaction(item.id, currentUserId, emoji);
                }}
                style={[styles.reactionBadge, { backgroundColor: colors.surfaceVariant }]}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
                <Text style={[styles.reactionCount, { color: colors.textSecondary }]}>{count}</Text>
              </Pressable>
            ))}
            <Text style={[styles.memoTime, { color: colors.textSecondary }]}>
              {formatTime(item.created)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const dockSpacer = keyboardVisible
    ? Math.max(insets.bottom, 8)
    : Math.max(insets.bottom, 10) + 114;

  const canSend = Boolean(content.trim() || attachedUri);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
      <AmbientBackdrop />
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top + 16, 52), borderBottomColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Memos</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {space ? space.name : 'Personal'} · {memos.length} memo{memos.length === 1 ? '' : 's'}
          </Text>
        </View>
        <View style={styles.avatars}>
          {(space?.members || []).slice(0, 3).map((m, i) => (
            <Avatar
              key={m.id}
              user={m}
              size={28}
              showBorder={false}
              style={{
                marginLeft: i === 0 ? 0 : -8,
                borderColor: colors.background,
                borderWidth: 2,
              }}
            />
          ))}
        </View>
      </View>

      {memos.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState
            emoji="💬"
            title="A quiet space for quick memos"
            subtitle="Drop thoughts, photos, or replies — tap any memo to react."
          />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={memos}
          keyExtractor={(item) => item.id}
          renderItem={renderMemo}
          contentContainerStyle={styles.memoList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
        />
      )}

      <View
        style={[
          styles.footerWrap,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: dockSpacer,
          },
        ]}
      >
        {replyTo && (
          <View style={[styles.composerBanner, { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.composerBannerText, { color: colors.text }]} numberOfLines={1}>
              Replying to: {replyTo.content || 'Photo'}
            </Text>
            <Pressable onPress={() => setReplyTo(null)}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        )}

        {attachedUri && (
          <View style={styles.attachmentPreviewRow}>
            <Image source={{ uri: attachedUri }} style={styles.attachmentThumb} />
            <Pressable onPress={() => setAttachedUri(null)} style={styles.removeAttachBtn}>
              <Ionicons name="close-circle" size={20} color={colors.error} />
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <Pressable
            onPress={pickAttachment}
            style={[styles.attachBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="image-outline" size={20} color={colors.textSecondary} />
          </Pressable>

          <View
            style={[
              styles.inputContainer,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TextInput
              ref={inputRef}
              placeholder="Write a quick memo..."
              value={content}
              onChangeText={setContent}
              style={[styles.input, { color: colors.text }]}
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={MEMO_MAX_LENGTH}
            />
          </View>

          <Pressable
            onPress={send}
            disabled={!canSend || sending}
            style={[
              styles.sendBtn,
              { backgroundColor: colors.primary, opacity: canSend ? 1 : 0.45 },
            ]}
          >
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* Fullscreen Image Preview */}
      <Modal
        visible={Boolean(previewImage)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <Pressable style={styles.previewOverlay} onPress={() => setPreviewImage(null)}>
          {previewImage ? (
            <Image source={{ uri: previewImage }} style={styles.previewFull} resizeMode="contain" />
          ) : null}
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  statusText: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  memoList: { padding: 20, paddingBottom: 16 },
  memoRow: { flexDirection: 'row', marginBottom: 16, maxWidth: '84%' },
  memoRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  memoRowThem: { alignSelf: 'flex-start' },
  memoAvatar: { marginRight: 10 },
  memoContentWrap: { flexShrink: 1 },
  senderName: { fontSize: 12, fontWeight: '600', marginBottom: 4, marginLeft: 4 },
  replyQuote: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderLeftWidth: 3,
    marginBottom: 4,
  },
  replyQuoteText: { fontSize: 12 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  memoImage: { width: 200, height: 150, borderRadius: 14, marginBottom: 6 },
  memoText: { fontSize: 15, lineHeight: 21 },
  reactionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 6,
    gap: 6,
    alignSelf: 'flex-start',
  },
  reactionOption: { paddingHorizontal: 3 },
  actionSep: { width: 1, height: 16, marginHorizontal: 2 },
  replyActionBtn: { paddingHorizontal: 4 },
  bubbleFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  memoTime: { fontSize: 11, fontWeight: '500' },
  reactionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  reactionEmoji: { fontSize: 12 },
  reactionCount: { fontSize: 11, fontWeight: '700' },
  footerWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  composerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    marginBottom: 8,
    gap: 8,
  },
  composerBannerText: { fontSize: 12, fontWeight: '600', flex: 1 },
  attachmentPreviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  attachmentThumb: { width: 64, height: 64, borderRadius: 12 },
  removeAttachBtn: { marginLeft: -10, marginTop: -6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  attachBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputContainer: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  input: { fontSize: 15, maxHeight: 100, paddingVertical: 10 },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  previewFull: { width: '100%', height: '85%' },
});
