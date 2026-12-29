import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/tokens';

const useNativeDriver = Platform.OS !== 'web';

/** Panel that slides from the bottom, with a fixed header, close button and scrollable body. */
export function BottomSheet({ header, closeLabel, onClose, onBack, overlay, footer, bodyKey, children }: {
  header: React.ReactNode;
  closeLabel: string;
  onClose: () => void;
  /** Shows a back button and takes over the Android back gesture. */
  onBack?: () => void;
  /** Shown above the panel, for messages that the modal would otherwise cover. */
  overlay?: React.ReactNode;
  /** Stays visible below the scrolling body, for the main action. */
  footer?: (dismiss: (then?: () => void) => void) => React.ReactNode;
  /** Changing it scrolls the body back to the top. */
  bodyKey?: string;
  /** Receives a dismiss function that runs an action after the closing animation. */
  children: (dismiss: (then?: () => void) => void) => React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver }).start();
  }, [progress]);

  const dismiss = useCallback((then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver }).start(() => { onClose(); then?.(); });
  }, [onClose, progress]);

  return (
    <Modal transparent animationType="none" onRequestClose={() => { if (onBack) onBack(); else dismiss(); }}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => dismiss()} />
        </Animated.View>
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + insets.bottom, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [480, 0] }) }] }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={onBack} hitSlop={8} style={styles.close}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable> : null}
            {header}
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={() => dismiss()} hitSlop={8} style={styles.close}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView key={bodyKey} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>{children(dismiss)}</ScrollView>
          {footer ? <View style={styles.footer}>{footer(dismiss)}</View> : null}
        </Animated.View>
        {overlay}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { backgroundColor: 'rgba(15,28,17,0.5)' },
  sheet: { width: '100%', maxWidth: 560, maxHeight: '88%', backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#d5d9cf', marginTop: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: colors.surfaceMuted, alignSelf: 'flex-start' },
  footer: { gap: 10, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  body: { paddingHorizontal: 20, paddingBottom: 12, gap: 16 },
});
