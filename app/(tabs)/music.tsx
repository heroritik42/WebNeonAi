import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import { useApp, Track } from '@/context/AppContext';

function ProgressBar() {
  const colors = useColors();
  const { playbackPosition, duration, seekTo } = useApp();
  const pct = duration > 0 ? Math.min((playbackPosition / duration) * 100, 100) : 0;
  return (
    <View style={styles.progressWrap}>
      <View style={[styles.progressBg, { backgroundColor: colors.cardBorder }]}>
        <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
      </View>
      <View style={styles.progressTimes}>
        <Text style={[styles.timeText, { color: colors.muted }]}>{fmt(playbackPosition)}</Text>
        <Text style={[styles.timeText, { color: colors.muted }]}>{fmt(duration)}</Text>
      </View>
    </View>
  );
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function AlbumArt({ uri, size }: { uri: string; size: number }) {
  const colors = useColors();
  if (uri) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 12 }} />;
  }
  return (
    <View style={[{ width: size, height: size, borderRadius: 12, backgroundColor: colors.card2, alignItems: 'center', justifyContent: 'center' }]}>
      <Ionicons name="musical-note" size={size * 0.35} color={colors.primary} />
    </View>
  );
}

function NowPlayingCard() {
  const colors = useColors();
  const { currentTrack, isPlaying, togglePlayback, skipNext, skipPrev } = useApp();
  if (!currentTrack) return null;
  return (
    <LinearGradient colors={['rgba(180,79,255,0.18)', 'rgba(0,212,255,0.08)']} style={[styles.npCard, { borderColor: colors.primary + '40' }]}>
      <View style={styles.npHeader}>
        <Text style={[styles.npLabel, { color: colors.muted }]}>NOW PLAYING</Text>
        <Text style={[styles.npPreview, { color: colors.primary }]}>PREVIEW</Text>
      </View>
      <View style={styles.npBody}>
        <AlbumArt uri={currentTrack.albumArt} size={88} />
        <View style={styles.npInfo}>
          <Text style={[styles.npTitle, { color: colors.foreground }]} numberOfLines={2}>{currentTrack.title}</Text>
          <Text style={[styles.npArtist, { color: colors.muted }]} numberOfLines={1}>{currentTrack.artist}</Text>
          <Text style={[styles.npAlbum, { color: colors.muted }]} numberOfLines={1}>{currentTrack.album}</Text>
        </View>
      </View>
      <ProgressBar />
      <View style={styles.npControls}>
        <TouchableOpacity onPress={skipPrev} style={styles.ctrlBtn}>
          <Ionicons name="play-skip-back" size={24} color={colors.muted} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={togglePlayback}
          style={[styles.playBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
        >
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={26} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={skipNext} style={styles.ctrlBtn}>
          <Ionicons name="play-skip-forward" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

function TrackRow({ track, index }: { track: Track; index: number }) {
  const colors = useColors();
  const { playTrack, searchResults, currentTrack, isPlaying } = useApp();
  const isActive = currentTrack?.id === track.id;
  return (
    <TouchableOpacity
      style={[styles.trackRow, { borderColor: isActive ? colors.primary + '40' : colors.cardBorder, backgroundColor: isActive ? colors.primary + '10' : colors.card }]}
      onPress={() => playTrack(track, searchResults)}
      activeOpacity={0.75}
    >
      <AlbumArt uri={track.albumArt} size={44} />
      <View style={styles.trackInfo}>
        <Text style={[styles.trackTitle, { color: isActive ? colors.primary : colors.foreground }]} numberOfLines={1}>{track.title}</Text>
        <Text style={[styles.trackArtist, { color: colors.muted }]} numberOfLines={1}>{track.artist}</Text>
      </View>
      <View style={styles.trackRight}>
        {isActive && isPlaying ? (
          <Ionicons name="volume-high" size={16} color={colors.primary} />
        ) : (
          <Text style={[styles.trackDur, { color: colors.muted }]}>{fmt(track.duration)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function MusicScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { searchResults, isSearching, searchMusic, currentTrack } = useApp();
  const [query, setQuery] = useState('');

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const handleSearch = useCallback(() => {
    if (query.trim()) searchMusic(query.trim());
  }, [query]);

  const bottomPad = currentTrack
    ? (Platform.OS === 'web' ? 84 : 60) + 62
    : (Platform.OS === 'web' ? 84 : 60);

  return (
    <LinearGradient colors={[colors.background, colors.card]} style={styles.root}>
      <View style={[styles.ambientGlow, { backgroundColor: colors.glowPrimary }]} pointerEvents="none" />
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>MUSIC</Text>
        <View style={[styles.searchBar, { backgroundColor: colors.card2, borderColor: colors.cardBorder }]}>
          <Ionicons name="search" size={16} color={colors.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search songs, artists..."
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {isSearching && <ActivityIndicator size="small" color={colors.primary} />}
        </View>
      </View>

      <FlatList
        data={searchResults}
        keyExtractor={(t) => t.id}
        renderItem={({ item, index }) => <TrackRow track={item} index={index} />}
        ListHeaderComponent={<NowPlayingCard />}
        ListEmptyComponent={
          !isSearching ? (
            <View style={styles.empty}>
              <Ionicons name="musical-notes-outline" size={48} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>Say "Play [song name]" or search above</Text>
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad + 8 }}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!searchResults.length || !!currentTrack}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ambientGlow: {
    position: 'absolute', width: 280, height: 280, borderRadius: 140,
    top: 100, right: -80, opacity: 0.3,
  },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  screenTitle: { fontSize: 18, fontWeight: '700', letterSpacing: 3, marginBottom: 12, fontFamily: 'Inter_700Bold' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular' },
  npCard: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 16 },
  npHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  npLabel: { fontSize: 10, letterSpacing: 3, fontWeight: '600' },
  npPreview: { fontSize: 9, letterSpacing: 2, fontWeight: '700', borderWidth: 1, borderColor: 'currentColor', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  npBody: { flexDirection: 'row', gap: 14, marginBottom: 16 },
  npInfo: { flex: 1, justifyContent: 'center' },
  npTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4, fontFamily: 'Inter_700Bold' },
  npArtist: { fontSize: 13, marginBottom: 2 },
  npAlbum: { fontSize: 11 },
  npControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginTop: 12 },
  playBtn: {
    width: 60, height: 60, borderRadius: 30,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowRadius: 16, shadowOpacity: 0.6, elevation: 8,
  },
  ctrlBtn: { padding: 8 },
  progressWrap: { marginVertical: 4 },
  progressBg: { height: 3, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  progressTimes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  timeText: { fontSize: 11 },
  trackRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 10, borderRadius: 12, borderWidth: 1, marginBottom: 8,
  },
  trackInfo: { flex: 1 },
  trackTitle: { fontSize: 14, fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
  trackArtist: { fontSize: 12, marginTop: 2 },
  trackRight: { paddingLeft: 4 },
  trackDur: { fontSize: 11 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', maxWidth: 220 },
});
