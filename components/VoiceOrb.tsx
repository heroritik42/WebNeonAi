import React, { useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import type { VoiceState } from '@/context/AppContext';

interface Props {
  state: VoiceState;
  onPressIn: () => void;
  onPressOut: () => void;
}

export function VoiceOrb({ state, onPressIn, onPressOut }: Props) {
  const colors = useColors();
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const scale = useSharedValue(1);
  const wave1 = useSharedValue(1);
  const wave2 = useSharedValue(1);
  const wave1Opacity = useSharedValue(0.5);
  const wave2Opacity = useSharedValue(0.3);

  useEffect(() => {
    ring1.value = withRepeat(withTiming(360, { duration: 3000, easing: Easing.linear }), -1, false);
    ring2.value = withRepeat(withTiming(-360, { duration: 2000, easing: Easing.linear }), -1, false);
    wave1.value = withRepeat(withSequence(withTiming(1.4, { duration: 1800 }), withTiming(1, { duration: 1800 })), -1, false);
    wave2.value = withRepeat(withSequence(withTiming(1.7, { duration: 2400 }), withTiming(1, { duration: 2400 })), -1, false);
    wave1Opacity.value = withRepeat(withSequence(withTiming(0, { duration: 1800 }), withTiming(0.5, { duration: 0 })), -1, false);
    wave2Opacity.value = withRepeat(withSequence(withTiming(0, { duration: 2400 }), withTiming(0.3, { duration: 0 })), -1, false);
  }, []);

  useEffect(() => {
    cancelAnimation(scale);
    if (state === 'idle') {
      scale.value = withRepeat(withSequence(withTiming(1.04, { duration: 1600 }), withTiming(1, { duration: 1600 })), -1, false);
    } else if (state === 'recording') {
      scale.value = withRepeat(withSequence(withTiming(1.12, { duration: 300 }), withTiming(0.98, { duration: 300 })), -1, false);
    } else if (state === 'processing') {
      scale.value = withRepeat(withSequence(withTiming(1.08, { duration: 600 }), withTiming(1, { duration: 600 })), -1, false);
    } else {
      scale.value = withTiming(1);
    }
  }, [state]);

  const orbColor =
    state === 'recording' ? colors.secondary :
    state === 'processing' ? colors.accent :
    state === 'error' ? '#ff4444' :
    colors.primary;

  const ring1Style = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring1.value}deg` }] }));
  const ring2Style = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring2.value}deg` }] }));
  const coreStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const wave1Style = useAnimatedStyle(() => ({ transform: [{ scale: wave1.value }], opacity: wave1Opacity.value }));
  const wave2Style = useAnimatedStyle(() => ({ transform: [{ scale: wave2.value }], opacity: wave2Opacity.value }));

  const iconName = state === 'recording' ? 'stop' : state === 'processing' ? 'sync' : 'mic';

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.wave, { borderColor: orbColor }, wave2Style]} />
      <Animated.View style={[styles.wave, { borderColor: orbColor }, wave1Style]} />
      <Animated.View style={[styles.ring, styles.ring1, { borderColor: orbColor + '60' }, ring1Style]} />
      <Animated.View style={[styles.ring, styles.ring2, { borderColor: colors.success + '50' }, ring2Style]} />
      <TouchableOpacity onPressIn={onPressIn} onPressOut={onPressOut} activeOpacity={0.85}>
        <Animated.View
          style={[
            styles.core,
            {
              backgroundColor: colors.card2,
              borderColor: orbColor,
              shadowColor: orbColor,
            },
            coreStyle,
          ]}
        >
          <Ionicons name={iconName} size={42} color={orbColor} />
        </Animated.View>
      </TouchableOpacity>
      <Text style={[styles.hint, { color: colors.muted }]}>
        {state === 'recording' ? 'LISTENING...' : state === 'processing' ? 'PROCESSING...' : state === 'error' ? 'ERROR' : 'HOLD TO SPEAK'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', width: 240, height: 280 },
  wave: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 1 },
  ring: { position: 'absolute', borderWidth: 1.5 },
  ring1: { width: 210, height: 210, borderRadius: 105, borderStyle: 'dashed' },
  ring2: { width: 180, height: 180, borderRadius: 90 },
  core: {
    width: 148, height: 148, borderRadius: 74, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowRadius: 24, shadowOpacity: 0.7, elevation: 12,
  },
  hint: { marginTop: 20, fontSize: 11, letterSpacing: 3, fontWeight: '600' },
});
