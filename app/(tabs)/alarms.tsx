import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, Alarm } from '@/context/AppContext';

function AlarmRow({ alarm }: { alarm: Alarm }) {
  const colors = useColors();
  const { removeAlarm, toggleAlarm } = useApp();
  const [h, m] = alarm.time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;

  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      removeAlarm(alarm.id);
      return;
    }
    Alert.alert('Delete Alarm', `Delete "${alarm.label}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeAlarm(alarm.id) },
    ]);
  };

  return (
    <View style={[styles.alarmRow, { backgroundColor: colors.card, borderColor: alarm.enabled ? colors.primary + '30' : colors.cardBorder }]}>
      <View style={styles.alarmLeft}>
        <View style={styles.timeRow}>
          <Text style={[styles.alarmTime, { color: alarm.enabled ? colors.foreground : colors.muted }]}>
            {String(hour12).padStart(2, '0')}:{m}
          </Text>
          <Text style={[styles.alarmAmpm, { color: alarm.enabled ? colors.primary : colors.muted }]}>{ampm}</Text>
        </View>
        <Text style={[styles.alarmLabel, { color: colors.muted }]}>{alarm.label}</Text>
      </View>
      <View style={styles.alarmRight}>
        <Switch
          value={alarm.enabled}
          onValueChange={() => toggleAlarm(alarm.id)}
          trackColor={{ false: colors.cardBorder, true: colors.primary + '80' }}
          thumbColor={alarm.enabled ? colors.primary : colors.muted}
        />
        <TouchableOpacity onPress={confirmDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.muted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function AddAlarmModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const { addAlarm } = useApp();
  const [hour, setHour] = useState('07');
  const [minute, setMinute] = useState('00');
  const [label, setLabel] = useState('Alarm');
  const [ampm, setAmpm] = useState<'AM' | 'PM'>('AM');

  const handleAdd = () => {
    let h = parseInt(hour) || 0;
    const m = parseInt(minute) || 0;
    if (ampm === 'PM' && h !== 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    addAlarm(time, label || 'Alarm');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.card2, borderColor: colors.primary + '40' }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>NEW ALARM</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Time picker */}
          <View style={styles.timePicker}>
            <TextInput
              style={[styles.timeField, { color: colors.foreground, borderColor: colors.primary + '50', backgroundColor: colors.card }]}
              value={hour}
              onChangeText={(v) => setHour(v.replace(/\D/g, '').slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="07"
              placeholderTextColor={colors.muted}
              selectTextOnFocus
            />
            <Text style={[styles.timeSep, { color: colors.foreground }]}>:</Text>
            <TextInput
              style={[styles.timeField, { color: colors.foreground, borderColor: colors.primary + '50', backgroundColor: colors.card }]}
              value={minute}
              onChangeText={(v) => setMinute(v.replace(/\D/g, '').slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="00"
              placeholderTextColor={colors.muted}
              selectTextOnFocus
            />
            <TouchableOpacity
              style={[styles.ampmBtn, { borderColor: colors.primary + '50', backgroundColor: colors.card }]}
              onPress={() => setAmpm((p) => (p === 'AM' ? 'PM' : 'AM'))}
            >
              <Text style={[styles.ampmText, { color: colors.primary }]}>{ampm}</Text>
            </TouchableOpacity>
          </View>

          {/* Label */}
          <TextInput
            style={[styles.labelInput, { color: colors.foreground, borderColor: colors.cardBorder, backgroundColor: colors.card }]}
            value={label}
            onChangeText={setLabel}
            placeholder="Alarm label"
            placeholderTextColor={colors.muted}
          />

          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={handleAdd}
          >
            <Text style={styles.addBtnText}>SET ALARM</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function AlarmsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { alarms } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 84 + 34 : insets.bottom + 60 + 16;

  return (
    <LinearGradient colors={[colors.background, colors.card]} style={styles.root}>
      <View style={[styles.ambientGlow, { backgroundColor: colors.glowSecondary }]} pointerEvents="none" />

      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>ALARMS</Text>
        <TouchableOpacity
          style={[styles.addAlarmBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAdd(true)}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addAlarmText}>ADD</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={alarms}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <AlarmRow alarm={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="alarm-outline" size={52} color={colors.muted} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Alarms</Text>
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              Say "Set alarm for 7 AM" or tap ADD
            </Text>
          </View>
        }
      />

      {/* Voice tip */}
      <View style={[styles.voiceTip, { backgroundColor: colors.card, borderTopColor: colors.cardBorder, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 68 }]}>
        <Ionicons name="mic" size={14} color={colors.primary} />
        <Text style={[styles.voiceTipText, { color: colors.muted }]}>
          Say "Set alarm for 7:30 AM" or "Wake me up at 6"
        </Text>
      </View>

      <AddAlarmModal visible={showAdd} onClose={() => setShowAdd(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ambientGlow: {
    position: 'absolute', width: 300, height: 300, borderRadius: 150,
    bottom: -50, left: -80, opacity: 0.3,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 16,
  },
  screenTitle: { fontSize: 18, fontWeight: '700', letterSpacing: 3, fontFamily: 'Inter_700Bold' },
  addAlarmBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
  },
  addAlarmText: { color: '#fff', fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  alarmRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 10,
  },
  alarmLeft: { flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  alarmTime: { fontSize: 36, fontWeight: '700', fontFamily: 'Inter_700Bold' },
  alarmAmpm: { fontSize: 14, fontWeight: '700' },
  alarmLabel: { fontSize: 12, marginTop: 4 },
  alarmRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deleteBtn: { padding: 4 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptyText: { fontSize: 14, textAlign: 'center', maxWidth: 220 },
  voiceTip: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1,
  },
  voiceTipText: { fontSize: 12, flex: 1 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end',
  },
  modalCard: {
    borderRadius: 24, borderWidth: 1, margin: 16, padding: 24,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 3, fontFamily: 'Inter_700Bold' },
  timePicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 20 },
  timeField: {
    width: 72, height: 72, textAlign: 'center', fontSize: 32, fontWeight: '700',
    borderRadius: 12, borderWidth: 1, fontFamily: 'Inter_700Bold',
  },
  timeSep: { fontSize: 32, fontWeight: '700' },
  ampmBtn: { width: 60, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1 },
  ampmText: { fontSize: 16, fontWeight: '700' },
  labelInput: {
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, marginBottom: 20,
  },
  addBtn: { borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14, letterSpacing: 2 },
});
