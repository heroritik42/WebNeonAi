import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';

interface Props {
  onPress?: () => void;
}

export function MusicPlayerBar({ onPress }: Props) {
  const colors = useColors();
  const { currentTrack, isPlaying, togglePlayback, skipNext } = useApp();
  if (!currentTrack) return null;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.92} style={[styles.bar, { backgroundColor: colors.card, borderTopColor: colors.cardBorder }]}>
      <View style={[styles.albumArt, { backgroundColor: colors.card2 }]}>
        {currentTrack.albumArt ? (
          <Image source={{ uri: currentTrack.albumArt }} style={styles.albumImg} />
        ) : (
          <Ionicons name="musical-note" size={20} color={colors.primary} />
        )}
      </View>
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{currentTrack.title}</Text>
        <Text style={[styles.artist, { color: colors.muted }]} numberOfLines={1}>{currentTrack.artist}</Text>
      </View>
      <TouchableOpacity onPress={togglePlayback} style={styles.btn}>
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={22} color={colors.primary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={skipNext} style={styles.btn}>
        <Ionicons name="play-skip-forward" size={20} color={colors.muted} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: 1, gap: 12,
  },
  albumArt: { width: 42, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  albumImg: { width: 42, height: 42 },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600' },
  artist: { fontSize: 12, marginTop: 1 },
  btn: { padding: 4 },
});
