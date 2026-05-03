import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { MusicPlayerBar } from '@/components/MusicPlayerBar';
import { useApp } from '@/context/AppContext';
import { useEffect } from 'react';

function TabBarBackground() {
  const colors = useColors();
  return (
    <View
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.cardBorder,
      }}
    />
  );
}

export default function TabLayout() {
  const colors = useColors();
  const router = useRouter();
  const { setNavigateTo, currentTrack } = useApp();

  useEffect(() => {
    setNavigateTo((screen: string) => {
      if (screen === 'music') router.push('/(tabs)/music' as any);
      else if (screen === 'alarms') router.push('/(tabs)/alarms' as any);
      else router.push('/(tabs)/' as any);
    });
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarShowLabel: false,
          tabBarBackground: () => <TabBarBackground />,
          tabBarStyle: {
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            height: Platform.OS === 'web' ? 84 : 60,
            paddingBottom: Platform.OS === 'web' ? 34 : 8,
            paddingTop: 8,
            elevation: 0,
          },
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="mic" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="music"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="musical-notes" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="alarms"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="alarm" size={size} color={color} />,
          }}
        />
      </Tabs>
      {currentTrack && (
        <View style={{ position: 'absolute', bottom: Platform.OS === 'web' ? 84 : 60, left: 0, right: 0 }}>
          <MusicPlayerBar onPress={() => router.push('/(tabs)/music' as any)} />
        </View>
      )}
    </View>
  );
}
