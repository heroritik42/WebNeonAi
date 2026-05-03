import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import type { Command } from '@/context/AppContext';

interface Props {
  commands: Command[];
}

function timeAgo(date: Date): string {
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export function CommandHistory({ commands }: Props) {
  const colors = useColors();
  if (commands.length === 0) return null;
  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.muted }]}>RECENT COMMANDS</Text>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {commands.slice(0, 8).map((cmd) => (
          <View key={cmd.id} style={[styles.item, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}>
            <Ionicons
              name={cmd.success ? 'checkmark-circle' : 'alert-circle'}
              size={14}
              color={cmd.success ? colors.success : colors.secondary}
              style={styles.icon}
            />
            <View style={styles.textWrap}>
              {!!cmd.text && <Text style={[styles.cmdText, { color: colors.foreground }]} numberOfLines={1}>{cmd.text}</Text>}
              <Text style={[styles.actionText, { color: colors.muted }]} numberOfLines={1}>{cmd.action}</Text>
            </View>
            <Text style={[styles.time, { color: colors.muted }]}>{timeAgo(new Date(cmd.timestamp))}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, marginTop: 8 },
  label: { fontSize: 10, letterSpacing: 3, fontWeight: '600', marginBottom: 8 },
  list: { flex: 1 },
  item: {
    flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10,
    borderWidth: 1, marginBottom: 6, gap: 8,
  },
  icon: { flexShrink: 0 },
  textWrap: { flex: 1 },
  cmdText: { fontSize: 13, fontWeight: '600' },
  actionText: { fontSize: 11, marginTop: 1 },
  time: { fontSize: 10, flexShrink: 0 },
});
