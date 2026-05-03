import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import type { WeatherData } from '@/context/AppContext';

const WEATHER_ICONS: Record<number, string> = {
  0: 'sunny', 1: 'partly-sunny', 2: 'partly-sunny', 3: 'cloudy',
  45: 'cloud', 48: 'cloud', 51: 'rainy', 61: 'rainy',
  71: 'snow', 80: 'thunderstorm', 95: 'thunderstorm',
};

function getWeatherIcon(code: number): keyof typeof Ionicons.glyphMap {
  for (const k of Object.keys(WEATHER_ICONS).map(Number).sort((a, b) => b - a)) {
    if (code >= k) return (WEATHER_ICONS[k] + '-outline') as keyof typeof Ionicons.glyphMap;
  }
  return 'sunny-outline';
}

interface Props {
  weather: WeatherData;
  onRefresh?: () => void;
  loading?: boolean;
}

export function WeatherCard({ weather, onRefresh, loading }: Props) {
  const colors = useColors();
  return (
    <LinearGradient
      colors={['rgba(0,212,255,0.12)', 'rgba(0,212,255,0.04)']}
      style={[styles.card, { borderColor: colors.cardBorder }]}
    >
      <View style={styles.row}>
        <View>
          <Text style={[styles.city, { color: colors.muted }]}>{weather.city.toUpperCase()}</Text>
          <Text style={[styles.temp, { color: colors.foreground }]}>{weather.temperature}°</Text>
          <Text style={[styles.cond, { color: colors.accent }]}>{weather.condition}</Text>
        </View>
        <View style={styles.right}>
          <Ionicons name={getWeatherIcon(weather.weatherCode)} size={40} color={colors.accent} />
          <Text style={[styles.stat, { color: colors.muted }]}>
            {'\u{1F4A7}'} {weather.humidity}%  {'\u{1F32C}'} {weather.windSpeed}km/h
          </Text>
        </View>
      </View>
      <View style={styles.statsRow}>
        <Text style={[styles.statItem, { color: colors.muted }]}>Feels like <Text style={{ color: colors.foreground }}>{weather.feelsLike}°</Text></Text>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh}>
            <Ionicons name="refresh" size={14} color={colors.muted} />
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16, borderWidth: 1, padding: 16, marginHorizontal: 16, marginBottom: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  right: { alignItems: 'flex-end', gap: 8 },
  city: { fontSize: 10, letterSpacing: 3, fontWeight: '600', marginBottom: 2 },
  temp: { fontSize: 40, fontWeight: '700', lineHeight: 46 },
  cond: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  stat: { fontSize: 11, marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  statItem: { fontSize: 12 },
});
