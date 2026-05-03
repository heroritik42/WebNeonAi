import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { VoiceOrb } from '@/components/VoiceOrb';
import { WeatherCard } from '@/components/WeatherCard';
import { CommandHistory } from '@/components/CommandHistory';

const QUICK_CMDS = [
  { icon: 'musical-notes', label: 'Play music', cmd: 'Play top Bollywood hits' },
  { icon: 'alarm', label: 'Set alarm', cmd: 'Set alarm for 7 AM' },
  { icon: 'partly-sunny', label: 'Weather', cmd: 'What is the weather today?' },
  { icon: 'play-skip-forward', label: 'Next track', cmd: 'Play next song' },
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    voiceState, commandHistory, weather, weatherLoading,
    refreshWeather, startRecording, stopRecording, processTextCommand,
  } = useApp();
  const [textInput, setTextInput] = useState('');

  const handleSend = () => {
    if (!textInput.trim()) return;
    processTextCommand(textInput.trim());
    setTextInput('');
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <LinearGradient colors={[colors.background, colors.card]} style={styles.root}>
      {/* Ambient glow */}
      <View style={[styles.glow1, { backgroundColor: colors.glowPrimary }]} pointerEvents="none" />
      <View style={[styles.glow2, { backgroundColor: colors.glowAccent }]} pointerEvents="none" />

      <KeyboardAvoidingView style={styles.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingTop: topPad + 8 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.logo, { color: colors.foreground }]}>NEON ASSISTANT</Text>
              <Text style={[styles.logoSub, { color: colors.muted }]}>FULL VOICE CONTROL</Text>
            </View>
            <View style={[styles.statusPill, { borderColor: colors.success + '60', backgroundColor: colors.success + '18' }]}>
              <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.statusText, { color: colors.success }]}>ACTIVE</Text>
            </View>
          </View>

          {/* Weather */}
          {weatherLoading && (
            <View style={styles.weatherLoader}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          )}
          {weather && !weatherLoading && (
            <WeatherCard weather={weather} onRefresh={refreshWeather} loading={weatherLoading} />
          )}

          {/* Orb */}
          <View style={styles.orbWrap}>
            <VoiceOrb state={voiceState} onPressIn={startRecording} onPressOut={stopRecording} />
          </View>

          {/* Quick commands */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
            {QUICK_CMDS.map((q) => (
              <TouchableOpacity
                key={q.cmd}
                style={[styles.quickChip, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
                onPress={() => processTextCommand(q.cmd)}
                activeOpacity={0.75}
              >
                <Ionicons name={q.icon as any} size={14} color={colors.accent} />
                <Text style={[styles.quickLabel, { color: colors.muted }]}>{q.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Command history */}
          <CommandHistory commands={commandHistory} />
        </ScrollView>

        {/* Text input bar */}
        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.cardBorder,
              paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 8,
            },
          ]}
        >
          <TextInput
            style={[styles.input, { backgroundColor: colors.card2, color: colors.foreground, borderColor: colors.cardBorder }]}
            placeholder="Or type a command..."
            placeholderTextColor={colors.muted}
            value={textInput}
            onChangeText={setTextInput}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
            onPress={handleSend}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  kav: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },
  glow1: {
    position: 'absolute', width: 300, height: 300, borderRadius: 150,
    top: -80, left: -80, opacity: 0.4,
  },
  glow2: {
    position: 'absolute', width: 250, height: 250, borderRadius: 125,
    bottom: 100, right: -60, opacity: 0.3,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 16,
  },
  logo: { fontSize: 20, fontWeight: '700', letterSpacing: 2, fontFamily: 'Inter_700Bold' },
  logoSub: { fontSize: 9, letterSpacing: 4, marginTop: 2, fontFamily: 'Inter_500Medium' },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, letterSpacing: 2, fontWeight: '700' },
  weatherLoader: { alignItems: 'center', paddingVertical: 12 },
  orbWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  quickRow: { paddingHorizontal: 16, gap: 8, paddingVertical: 4 },
  quickChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7,
  },
  quickLabel: { fontSize: 12, fontWeight: '500' },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: 1 },
  input: {
    flex: 1, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, fontFamily: 'Inter_400Regular',
  },
  sendBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
