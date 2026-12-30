import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Modal,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { AmbientBackdrop, Card, Avatar, Button, Input } from '../components';
import { hapticLight, hapticSuccess } from '../lib/haptics';
import { getSyncQueue, removeSyncOperation, SyncOperation } from '../lib/syncQueue';
import { useAuthStore } from '../stores/authStore';

export function SettingsScreen({ navigation }: any) {
  const { colors, theme, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    user,
    isGuest,
    space,
    pendingSyncCount,
    syncNow,
    updateProfile,
    updateAvatar,
    leaveSpace,
    regenerateInviteCode,
    removeMember,
    logout,
  } = useAuthStore();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [membersModalVisible, setMembersModalVisible] = useState(false);
  const [queueModalVisible, setQueueModalVisible] = useState(false);
  const [queueItems, setQueueItems] = useState<SyncOperation[]>([]);
  const [editName, setEditName] = useState(user?.name || '');
  const [syncing, setSyncing] = useState(false);

  const openQueueInspector = async () => {
    const items = await getSyncQueue();
    setQueueItems(items);
    setQueueModalVisible(true);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Your local personal data stays saved on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const handleSync = async () => {
    if (isGuest) {
      navigation.navigate('Login');
      return;
    }
    setSyncing(true);
    try {
      const res = await syncNow();
      hapticSuccess();
      Alert.alert(
        'Sync Complete',
        res.remaining === 0
          ? `All changes synced (${res.synced} uploaded).`
          : `${res.synced} synced, ${res.remaining} still pending.`
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!space?.inviteCode) return;
    hapticLight();
    await Clipboard.setStringAsync(space.inviteCode);
    Alert.alert('Copied', `Invite code ${space.inviteCode} copied`);
  };

  const handleRegenerateCode = () => {
    if (!space) return;
    Alert.alert(
      'Regenerate Invite Code',
      'The old code will stop working immediately. Generate a new 6-digit code?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          onPress: async () => {
            try {
              const newCode = await regenerateInviteCode(space.id);
              hapticSuccess();
              Alert.alert('Updated', `New invite code: ${newCode}`);
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Could not regenerate code');
            }
          },
        },
      ]
    );
  };

  const handleRemoveMember = (memberId: string, memberName: string) => {
    if (!space) return;
    Alert.alert('Remove Member', `Remove ${memberName} from "${space.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeMember(space.id, memberId);
            hapticSuccess();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Failed to remove member');
          }
        },
      },
    ]);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) return;
    await updateProfile(editName.trim());
    hapticSuccess();
    setEditModalVisible(false);
  };

  const handlePickAvatar = async () => {
    if (isGuest) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to set an avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const manipulated = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 400, height: 400 } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    await updateAvatar({ uri: manipulated.uri, type: 'image/jpeg', name: 'avatar.jpg' });
    hapticSuccess();
  };

  const members = space?.members || [];
  const isOwner = Boolean(space && user && space.ownerId === user.id);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AmbientBackdrop />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + 16, 52), paddingBottom: 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

        <Card style={styles.profileCard}>
          <Pressable onPress={handlePickAvatar} disabled={isGuest}>
            <Avatar user={user} size={64} showBorder={!isGuest} />
          </Pressable>
          <Text style={[styles.names, { color: colors.text }]}>
            {isGuest ? 'Offline Guest' : user?.name || user?.email}
          </Text>
          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            {isGuest
              ? 'Working locally in Personal Space'
              : space
              ? `Active: ${space.name} · ${members.length} member${members.length === 1 ? '' : 's'}`
              : user?.email}
          </Text>
          {isGuest ? (
            <Button
              title="Sign In / Create Account"
              onPress={() => navigation.navigate('Login')}
              style={styles.editBtn}
            />
          ) : (
            <Button
              title="Edit Profile"
              onPress={() => {
                setEditName(user?.name || '');
                setEditModalVisible(true);
              }}
              variant="outline"
              style={styles.editBtn}
            />
          )}
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SYNC & OFFLINE</Text>
        <Card style={styles.cardGap}>
          <Pressable onPress={handleSync} style={styles.row}>
            <View>
              <Text style={[styles.rowLabel, { color: colors.text }]}>
                {isGuest ? 'Enable Cloud Sync' : syncing ? 'Syncing...' : 'Sync Pending Changes'}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {isGuest
                  ? 'Sign in to back up & share spaces'
                  : `${pendingSyncCount} pending upload(s)`}
              </Text>
            </View>
            <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} />
          </Pressable>
          {!isGuest && pendingSyncCount > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Pressable onPress={openQueueInspector} style={styles.row}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  Inspect Pending Queue ({pendingSyncCount})
                </Text>
                <Ionicons name="list-outline" size={18} color={colors.textSecondary} />
              </Pressable>
            </>
          )}
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SPACES</Text>
        <Card style={styles.cardGap}>
          <Pressable onPress={() => navigation.navigate('YourSpaces')} style={styles.row}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Manage & Switch Spaces</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </Pressable>
          {space ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Pressable onPress={() => setMembersModalVisible(true)} style={styles.row}>
                <View>
                  <Text style={[styles.rowLabel, { color: colors.text }]}>
                    Members ({members.length})
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    {isOwner ? 'View or manage space members' : 'See who is in this space'}
                  </Text>
                </View>
                <Ionicons name="people-outline" size={18} color={colors.primary} />
              </Pressable>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Pressable onPress={handleCopyInvite} style={styles.row}>
                <View>
                  <Text style={[styles.rowLabel, { color: colors.text }]}>
                    Invite Code: {space.inviteCode}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    Tap to copy & invite friends, family, or team
                  </Text>
                </View>
                <Ionicons name="copy-outline" size={18} color={colors.primary} />
              </Pressable>

              {isOwner ? (
                <>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Pressable onPress={handleRegenerateCode} style={styles.row}>
                    <Text style={[styles.rowLabel, { color: colors.text }]}>
                      Regenerate Invite Code
                    </Text>
                    <Ionicons name="refresh-outline" size={18} color={colors.textSecondary} />
                  </Pressable>
                </>
              ) : (
                <>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Pressable
                    onPress={() => {
                      Alert.alert('Leave Space', `Leave "${space.name}"?`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Leave',
                          style: 'destructive',
                          onPress: () => leaveSpace(space.id),
                        },
                      ]);
                    }}
                    style={styles.row}
                  >
                    <Text style={[styles.rowLabel, { color: colors.error }]}>Leave Space</Text>
                    <Ionicons name="exit-outline" size={18} color={colors.error} />
                  </Pressable>
                </>
              )}
            </>
          ) : null}
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SPACE TOOLS</Text>
        <Card style={styles.cardGap}>
          <Pressable onPress={() => navigation.navigate('Shopping')} style={styles.row}>
            <View>
              <Text style={[styles.rowLabel, { color: colors.text }]}>Shopping & Wishlist</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Shared lists & saved product links
              </Text>
            </View>
            <Ionicons name="cart-outline" size={20} color={colors.primary} />
          </Pressable>
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>APPEARANCE</Text>
        <Card style={styles.cardGap}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: colors.text }]}>Theme</Text>
            <Pressable
              onPress={() => {
                hapticLight();
                toggleTheme();
              }}
              style={[styles.toggle, { backgroundColor: colors.surfaceVariant }]}
            >
              <Ionicons
                name={theme === 'light' ? 'moon-outline' : 'sunny-outline'}
                size={15}
                color={colors.text}
              />
              <Text style={[styles.toggleText, { color: colors.text }]}>
                {theme === 'light' ? 'Dark' : 'Light'}
              </Text>
            </Pressable>
          </View>
        </Card>

        {!isGuest && (
          <Button
            title="Sign Out"
            onPress={handleLogout}
            variant="outline"
            style={styles.logoutBtn}
          />
        )}
        <Text style={[styles.version, { color: colors.textSecondary }]}>
          TogetherSpace v1.0.0
        </Text>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceVariant }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
          <Text style={[styles.backText, { color: colors.text }]}>Back</Text>
        </Pressable>
      </View>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setEditModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Profile</Text>
            <Input
              label="Display Name"
              value={editName}
              onChangeText={setEditName}
              placeholder="Your name"
            />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button
                title="Cancel"
                onPress={() => setEditModalVisible(false)}
                variant="outline"
                style={{ flex: 1 }}
              />
              <Button title="Save" onPress={handleSaveProfile} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Space Members Modal */}
      <Modal
        visible={membersModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMembersModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMembersModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {space?.name} Members
            </Text>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {members.map((m) => {
                const memberIsOwner = m.id === space?.ownerId;
                return (
                  <View
                    key={m.id}
                    style={[styles.memberRow, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <Avatar user={m} size={36} showBorder={false} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: colors.text }]}>
                        {m.name || m.email}
                      </Text>
                      <Text style={[styles.memberRole, { color: colors.textSecondary }]}>
                        {memberIsOwner ? 'Owner' : 'Member'}
                        {m.email ? ` · ${m.email}` : ''}
                      </Text>
                    </View>
                    {isOwner && !memberIsOwner && (
                      <Pressable
                        onPress={() => handleRemoveMember(m.id, m.name || m.email)}
                        style={styles.removeBtn}
                      >
                        <Text style={{ color: colors.error, fontSize: 12, fontWeight: '700' }}>
                          Remove
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>
            <Button
              title="Close"
              onPress={() => setMembersModalVisible(false)}
              variant="outline"
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>

      {/* Pending Sync Queue Inspector Modal */}
      <Modal
        visible={queueModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQueueModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setQueueModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Pending Sync Queue</Text>
            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {queueItems.length === 0 ? (
                <Text style={{ color: colors.textSecondary, paddingVertical: 16 }}>
                  No pending items.
                </Text>
              ) : (
                queueItems.map((op) => (
                  <View
                    key={`${op.table}_${op.id}`}
                    style={[styles.memberRow, { backgroundColor: colors.surfaceVariant }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.memberName, { color: colors.text }]}>
                        {op.table} · {op.action}
                      </Text>
                      <Text style={[styles.memberRole, { color: colors.textSecondary }]}>
                        {new Date(op.queuedAt).toLocaleString()}
                      </Text>
                    </View>
                    <Pressable
                      onPress={async () => {
                        await removeSyncOperation(op.table, op.id);
                        setQueueItems(await getSyncQueue());
                      }}
                      style={styles.removeBtn}
                    >
                      <Text style={{ color: colors.error, fontSize: 12, fontWeight: '700' }}>
                        Discard
                      </Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
            <Button
              title="Close"
              onPress={() => setQueueModalVisible(false)}
              variant="outline"
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20 },
  title: { fontSize: 30, fontWeight: '800', marginBottom: 18, letterSpacing: -0.4 },
  profileCard: { alignItems: 'center', marginBottom: 22, paddingVertical: 20 },
  names: { fontSize: 18, fontWeight: '700', marginTop: 10 },
  subText: { fontSize: 13, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  editBtn: { alignSelf: 'stretch' },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 8,
    marginTop: 6,
  },
  cardGap: { marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  rowLabel: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  toggleText: { fontWeight: '700', fontSize: 13 },
  logoutBtn: { marginTop: 6 },
  version: { textAlign: 'center', marginTop: 20, fontSize: 12 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
  },
  backText: { fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20,18,16,0.42)', justifyContent: 'flex-end' },
  modalCard: { padding: 20, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 14 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
    gap: 12,
  },
  memberName: { fontSize: 14, fontWeight: '700' },
  memberRole: { fontSize: 12, marginTop: 1 },
  removeBtn: { paddingHorizontal: 10, paddingVertical: 6 },
});
