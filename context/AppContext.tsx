import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { apiRequest } from '@/lib/query-client';

// ── Types ──────────────────────────────────────────────────────────────────

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArt: string;
  previewUrl: string;
  duration: number;
}

export interface Command {
  id: string;
  text: string;
  action: string;
  timestamp: Date;
  success: boolean;
}

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  condition: string;
  weatherCode: number;
  city: string;
}

export interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  notificationId?: string;
}

export type VoiceState = 'idle' | 'recording' | 'processing' | 'error';

interface AppContextType {
  voiceState: VoiceState;
  transcript: string;
  commandHistory: Command[];
  currentTrack: Track | null;
  isPlaying: boolean;
  playbackPosition: number;
  duration: number;
  queue: Track[];
  queueIndex: number;
  searchResults: Track[];
  isSearching: boolean;
  weather: WeatherData | null;
  weatherLoading: boolean;
  alarms: Alarm[];
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  processTextCommand: (text: string) => Promise<void>;
  searchMusic: (query: string) => Promise<void>;
  playTrack: (track: Track, list?: Track[]) => Promise<void>;
  togglePlayback: () => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrev: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  refreshWeather: () => Promise<void>;
  addAlarm: (time: string, label: string) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  navigateTo: ((screen: string) => void) | null;
  setNavigateTo: (fn: (screen: string) => void) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [commandHistory, setCommandHistory] = useState<Command[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [duration, setDuration] = useState(30);
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [navigateFn, setNavigateFn] = useState<((s: string) => void) | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const queueRef = useRef<Track[]>([]);
  const queueIndexRef = useRef(0);

  queueRef.current = queue;
  queueIndexRef.current = queueIndex;

  // ── Load alarms from storage ───────────────────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem('alarms').then((raw) => {
      if (raw) {
        try { setAlarms(JSON.parse(raw)); } catch {}
      }
    });
    refreshWeather();
    setupNotifications();
  }, []);

  const setupNotifications = async () => {
    if (Platform.OS === 'web') return;
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
  };

  const saveAlarms = async (list: Alarm[]) => {
    setAlarms(list);
    await AsyncStorage.setItem('alarms', JSON.stringify(list));
  };

  // ── Voice Recording ───────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      if (Platform.OS === 'web') {
        setVoiceState('error');
        addCommand('', 'Voice recording not supported on web. Use text input.', false);
        setTimeout(() => setVoiceState('idle'), 2000);
        return;
      }
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        setVoiceState('error');
        addCommand('', 'Microphone permission denied', false);
        setTimeout(() => setVoiceState('idle'), 2000);
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      recordingRef.current = rec;
      setVoiceState('recording');
      if (Platform.OS !== 'web') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch (e: any) {
      console.error('startRecording error', e);
      setVoiceState('error');
      setTimeout(() => setVoiceState('idle'), 2000);
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    try {
      setVoiceState('processing');
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
      });

      if (!uri) throw new Error('No recording URI');

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const res = await apiRequest('/api/voice/transcribe', {
        method: 'POST',
        body: JSON.stringify({ audio: base64, mimeType: 'audio/m4a' }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Transcription failed');
      }

      const { transcript: text } = await res.json();
      setTranscript(text);
      await processTextCommand(text);
    } catch (e: any) {
      console.error('stopRecording error', e);
      setVoiceState('error');
      addCommand('', e.message || 'Recording error', false);
      setTimeout(() => setVoiceState('idle'), 2000);
    }
  };

  const processTextCommand = useCallback(async (text: string) => {
    if (!text.trim()) { setVoiceState('idle'); return; }
    try {
      setVoiceState('processing');
      const res = await apiRequest('/api/voice/command', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      const command = await res.json();
      await executeCommand(text, command);
    } catch (e: any) {
      const msg = e?.message || String(e) || 'Unknown error';
      console.error('processTextCommand error:', msg, e);
      setVoiceState('error');
      addCommand(text, `Error: ${msg}`, false);
      setTimeout(() => setVoiceState('idle'), 2000);
    }
  }, []);

  const executeCommand = async (text: string, cmd: any) => {
    if (Platform.OS !== 'web') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    switch (cmd.type) {
      case 'play_music': {
        addCommand(text, `Playing: ${cmd.query}`, true);
        setVoiceState('idle');
        await searchAndPlayFirst(cmd.query);
        navigateFn?.('music');
        break;
      }
      case 'pause_music': {
        addCommand(text, 'Music paused', true);
        setVoiceState('idle');
        await togglePlayback();
        break;
      }
      case 'resume_music': {
        addCommand(text, 'Music resumed', true);
        setVoiceState('idle');
        await togglePlayback();
        break;
      }
      case 'next_track': {
        addCommand(text, 'Next track', true);
        setVoiceState('idle');
        await skipNext();
        break;
      }
      case 'prev_track': {
        addCommand(text, 'Previous track', true);
        setVoiceState('idle');
        await skipPrev();
        break;
      }
      case 'set_alarm': {
        const label = cmd.label || 'Alarm';
        addCommand(text, `Alarm set for ${cmd.time}`, true);
        setVoiceState('idle');
        await addAlarm(cmd.time, label);
        navigateFn?.('alarms');
        break;
      }
      case 'get_weather': {
        addCommand(text, 'Fetching weather...', true);
        setVoiceState('idle');
        await refreshWeather();
        break;
      }
      case 'open_music': {
        addCommand(text, 'Opening music player', true);
        setVoiceState('idle');
        navigateFn?.('music');
        break;
      }
      case 'open_alarms': {
        addCommand(text, 'Opening alarms', true);
        setVoiceState('idle');
        navigateFn?.('alarms');
        break;
      }
      default: {
        const response = cmd.response || `Command: "${text}"`;
        addCommand(text, response, true);
        setVoiceState('idle');
      }
    }
  };

  const addCommand = (text: string, action: string, success: boolean) => {
    const entry: Command = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text,
      action,
      timestamp: new Date(),
      success,
    };
    setCommandHistory((prev) => [entry, ...prev].slice(0, 20));
  };

  // ── Music ─────────────────────────────────────────────────────────────
  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    setPlaybackPosition(status.positionMillis ? status.positionMillis / 1000 : 0);
    if (status.durationMillis) setDuration(status.durationMillis / 1000);
    if (status.didJustFinish) {
      const nextIdx = queueIndexRef.current + 1;
      if (nextIdx < queueRef.current.length) {
        setQueueIndex(nextIdx);
        queueIndexRef.current = nextIdx;
        const next = queueRef.current[nextIdx];
        loadAndPlayTrack(next);
      } else {
        setIsPlaying(false);
        setPlaybackPosition(0);
      }
    }
  }, []);

  const loadAndPlayTrack = async (track: Track) => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.previewUrl },
        { shouldPlay: true },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      setCurrentTrack(track);
      setIsPlaying(true);
      setPlaybackPosition(0);
    } catch (e) {
      console.error('loadAndPlayTrack error', e);
    }
  };

  const playTrack = async (track: Track, list?: Track[]) => {
    if (list) {
      const idx = list.findIndex((t) => t.id === track.id);
      setQueue(list);
      setQueueIndex(idx >= 0 ? idx : 0);
      queueIndexRef.current = idx >= 0 ? idx : 0;
    }
    await loadAndPlayTrack(track);
  };

  const searchAndPlayFirst = async (query: string) => {
    try {
      setIsSearching(true);
      const res = await apiRequest(`/api/music/search?q=${encodeURIComponent(query)}&limit=10`);
      const data = await res.json();
      const tracks: Track[] = data.tracks || [];
      setSearchResults(tracks);
      setIsSearching(false);
      if (tracks.length > 0) {
        setQueue(tracks);
        setQueueIndex(0);
        queueIndexRef.current = 0;
        await loadAndPlayTrack(tracks[0]);
      }
    } catch (e) {
      setIsSearching(false);
      console.error('searchAndPlayFirst error', e);
    }
  };

  const searchMusic = async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    try {
      setIsSearching(true);
      const res = await apiRequest(`/api/music/search?q=${encodeURIComponent(query)}&limit=20`);
      const data = await res.json();
      setSearchResults(data.tracks || []);
    } catch (e) {
      console.error('searchMusic error', e);
    } finally {
      setIsSearching(false);
    }
  };

  const togglePlayback = async () => {
    if (!soundRef.current) return;
    const status = await soundRef.current.getStatusAsync();
    if (!status.isLoaded) return;
    if (status.isPlaying) {
      await soundRef.current.pauseAsync();
    } else {
      await soundRef.current.playAsync();
    }
  };

  const skipNext = async () => {
    const next = queueIndexRef.current + 1;
    if (next < queueRef.current.length) {
      setQueueIndex(next);
      queueIndexRef.current = next;
      await loadAndPlayTrack(queueRef.current[next]);
    }
  };

  const skipPrev = async () => {
    const prev = queueIndexRef.current - 1;
    if (prev >= 0) {
      setQueueIndex(prev);
      queueIndexRef.current = prev;
      await loadAndPlayTrack(queueRef.current[prev]);
    }
  };

  const seekTo = async (seconds: number) => {
    if (!soundRef.current) return;
    await soundRef.current.setPositionAsync(seconds * 1000);
  };

  // ── Weather ───────────────────────────────────────────────────────────
  const refreshWeather = useCallback(async () => {
    try {
      setWeatherLoading(true);
      let lat = '20.5937';
      let lon = '78.9629';
      if (Platform.OS !== 'web') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = loc.coords.latitude.toString();
          lon = loc.coords.longitude.toString();
        }
      }
      const res = await apiRequest(`/api/weather?lat=${lat}&lon=${lon}`);
      if (res.ok) {
        const data = await res.json();
        setWeather(data);
      }
    } catch (e: any) {
      console.error('refreshWeather error:', e?.message || String(e), e);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  // ── Alarms ────────────────────────────────────────────────────────────
  const addAlarm = async (time: string, label: string) => {
    if (Platform.OS === 'web') {
      const alarm: Alarm = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        time,
        label,
        enabled: true,
      };
      await saveAlarms([...alarms, alarm]);
      return;
    }
    try {
      const [hours, minutes] = time.split(':').map(Number);
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Neon Alarm',
          body: label,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          hour: hours,
          minute: minutes,
          repeats: false,
        },
      });
      const alarm: Alarm = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        time,
        label,
        enabled: true,
        notificationId,
      };
      await saveAlarms([...alarms, alarm]);
    } catch (e) {
      console.error('addAlarm error', e);
    }
  };

  const removeAlarm = async (id: string) => {
    const alarm = alarms.find((a) => a.id === id);
    if (alarm?.notificationId && Platform.OS !== 'web') {
      await Notifications.cancelScheduledNotificationAsync(alarm.notificationId);
    }
    await saveAlarms(alarms.filter((a) => a.id !== id));
  };

  const toggleAlarm = async (id: string) => {
    const updated = alarms.map((a) => {
      if (a.id !== id) return a;
      return { ...a, enabled: !a.enabled };
    });
    await saveAlarms(updated);
  };

  const setNavigateTo = (fn: (screen: string) => void) => {
    setNavigateFn(() => fn);
  };

  return (
    <AppContext.Provider
      value={{
        voiceState,
        transcript,
        commandHistory,
        currentTrack,
        isPlaying,
        playbackPosition,
        duration,
        queue,
        queueIndex,
        searchResults,
        isSearching,
        weather,
        weatherLoading,
        alarms,
        startRecording,
        stopRecording,
        processTextCommand,
        searchMusic,
        playTrack,
        togglePlayback,
        skipNext,
        skipPrev,
        seekTo,
        refreshWeather,
        addAlarm,
        removeAlarm,
        toggleAlarm,
        navigateTo: navigateFn,
        setNavigateTo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
