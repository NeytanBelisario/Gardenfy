import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openProfileSheet, setShellMenuOpen, useShellUi } from './shellUiStore';
import { colors } from '../../theme/tokens';
import { AccountAvatar } from '../../features/account/AccountAvatar';
import { useGardensState } from '../../features/gardens/store';
import { pointBalance } from '../../features/gardens/rewards';

const COLORS = {
  primary: colors.ink,
  overlay: 'rgba(8, 18, 10, 0.55)',
} as const;

type AppHeaderProps = {
  title?: string;
  mode?: 'menu' | 'back';
  onPressLeading?: () => void;
};

const menuItems = [
  { label: 'Meu espaço', icon: 'leaf-outline', route: '/profile' },
  { label: 'Agenda de cuidados', icon: 'calendar-outline', route: '/agenda' },
  { label: 'Perfil e configurações', icon: 'settings-outline' },
  { label: 'AR · Em breve', icon: 'cube-outline', route: '/preview' },
] as const;

export function AppHeader({
  title = 'Gardenfy',
  mode = 'menu',
  onPressLeading,
}: AppHeaderProps) {
  const router = useRouter();
  const { rewards } = useGardensState();
  const points = Math.max(0, pointBalance(rewards));
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { menuOpen } = useShellUi();
  const [drawerVisible, setDrawerVisible] = useState(false);
  const drawerWidth = Math.min(width * 0.9, 400);
  const drawerTranslateX = useRef(new Animated.Value(-drawerWidth)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!drawerVisible && !menuOpen) {
      drawerTranslateX.setValue(-drawerWidth);
      overlayOpacity.setValue(0);
    }
  }, [drawerTranslateX, drawerVisible, drawerWidth, menuOpen, overlayOpacity]);

  const animateOpen = useCallback(() => {
    drawerTranslateX.stopAnimation();
    overlayOpacity.stopAnimation();
    setShellMenuOpen(true);
    setDrawerVisible(true);

    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.timing(drawerTranslateX, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [drawerTranslateX, overlayOpacity]);

  const animateClose = useCallback((afterClose?: () => void) => {
    drawerTranslateX.stopAnimation();
    overlayOpacity.stopAnimation();

    Animated.parallel([
      Animated.timing(drawerTranslateX, {
        toValue: -drawerWidth,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setDrawerVisible(false);
      setShellMenuOpen(false);
      afterClose?.();
    });
  }, [drawerTranslateX, drawerWidth, overlayOpacity]);

  const edgeSwipeResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => mode === 'menu' && !drawerVisible,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          mode === 'menu' &&
          !drawerVisible &&
          gestureState.dx > 8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderGrant: () => {
          setShellMenuOpen(true);
          setDrawerVisible(true);
          drawerTranslateX.setValue(-drawerWidth);
          overlayOpacity.setValue(0);
        },
        onPanResponderMove: (_, gestureState) => {
          const progress = Math.max(0, Math.min(1, gestureState.dx / drawerWidth));
          drawerTranslateX.setValue(-drawerWidth + drawerWidth * progress);
          overlayOpacity.setValue(progress);
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldOpen = gestureState.dx > drawerWidth * 0.35 || gestureState.vx > 0.6;

          if (shouldOpen) {
            animateOpen();
            return;
          }

          animateClose();
        },
        onPanResponderTerminate: () => {
          animateClose();
        },
      }),
    [
      animateClose,
      animateOpen,
      drawerTranslateX,
      drawerVisible,
      drawerWidth,
      mode,
      overlayOpacity,
    ]
  );

  const drawerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          drawerVisible &&
          gestureState.dx < -8 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderMove: (_, gestureState) => {
          const clampedDx = Math.max(-drawerWidth, Math.min(0, gestureState.dx));
          const progress = 1 - Math.abs(clampedDx) / drawerWidth;
          drawerTranslateX.setValue(clampedDx);
          overlayOpacity.setValue(progress);
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldClose =
            gestureState.dx < -drawerWidth * 0.28 || gestureState.vx < -0.55;

          if (shouldClose) {
            animateClose();
            return;
          }

          animateOpen();
        },
        onPanResponderTerminate: () => {
          animateOpen();
        },
      }),
    [animateClose, animateOpen, drawerTranslateX, drawerVisible, drawerWidth, overlayOpacity]
  );

  const handleLeadingPress = () => {
    if (mode === 'menu') {
      drawerTranslateX.setValue(-drawerWidth);
      overlayOpacity.setValue(0);
      animateOpen();
      return;
    }

    // Without a handler the arrow still leaves the screen, even when it was opened by a direct link.
    if (onPressLeading) onPressLeading();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleCloseMenu = () => {
    animateClose();
  };

  const openProfile = () => openProfileSheet();

  return (
    <>
      {mode === 'menu' ? (
        <View style={styles.edgeSwipeZone} {...edgeSwipeResponder.panHandlers} />
      ) : null}

      <Modal
        transparent
        visible={drawerVisible}
        animationType="none"
        onRequestClose={handleCloseMenu}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <Animated.View style={[styles.drawerBackdrop, { opacity: overlayOpacity }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" style={StyleSheet.absoluteFill} onPress={handleCloseMenu} />
          </Animated.View>
          <Animated.View
            {...drawerPanResponder.panHandlers}
            style={[
              styles.drawer,
              {
                width: drawerWidth,
                paddingTop: insets.top + 20,
                transform: [{ translateX: drawerTranslateX }],
              },
            ]}
          >
            <View style={styles.drawerHeading}>
              <View style={rewards.redeemed.includes('foliage') ? styles.foliageFrame : undefined}><AccountAvatar size={52} /></View>
              <Text accessibilityRole="header" style={styles.drawerHeadingText}>Gardenfy</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" onPress={handleCloseMenu} style={styles.headerIconButton}>
                <Ionicons name="close" size={30} color={COLORS.primary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.drawerContent, { paddingBottom: insets.bottom + 24 }]}>
              <Pressable accessibilityRole="button" onPress={() => animateClose(() => router.push('/rewards'))} style={[styles.drawerItem, styles.walletItem]}>
                <View style={styles.drawerItemIcon}><Ionicons name="wallet-outline" size={24} color={COLORS.primary} /></View>
                <Text style={styles.drawerItemText}>Meus pontos</Text>
                <Text style={styles.pointsBadge}>{points}</Text>
              </Pressable>
            <View style={styles.drawerSection}>
              {menuItems.map((item) => (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  style={styles.drawerItem}
                  onPress={() => animateClose(() => { if ('route' in item) router.push(item.route); else openProfile(); })}
                >
                  <View style={styles.drawerItemIcon}>
                    <Ionicons name={item.icon} size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.drawerItemText}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.text} />
                </Pressable>
              ))}
            </View>

            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      <View
        style={[
          styles.header,
          {
            pointerEvents: drawerVisible ? 'none' : 'auto',
            paddingTop: insets.top + 4,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Pressable accessibilityRole="button" accessibilityLabel={mode === 'back' ? 'Voltar' : 'Abrir menu'} style={styles.headerIconButton} onPress={handleLeadingPress}>
            <Ionicons
              name={mode === 'back' ? 'arrow-back' : 'menu'}
              size={24}
              color={COLORS.primary}
            />
          </Pressable>

          <Text numberOfLines={2} style={styles.headerBrand}>{title}</Text>
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Abrir perfil e configurações" style={styles.avatarWrap} onPress={openProfile}>
          <AccountAvatar size={40} />
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  edgeSwipeZone: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 30,
    elevation: 30,
  },
  modalRoot: {
    flex: 1,
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.overlay,
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    maxWidth: 400,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    boxShadow: '6px 0px 18px rgba(0, 0, 0, 0.12)',
  },
  drawerSection: {
    gap: 12,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderRadius: 16,
  },
  drawerItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: {
    flex: 1,
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '500',
  },
  drawerHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 24 },
  drawerHeadingText: { flex: 1, color: colors.ink, fontSize: 24, fontWeight: '700' },
  drawerContent: { gap: 18 },
  walletItem: { backgroundColor: colors.surfaceMuted, borderRadius: 16, paddingHorizontal: 12 },
  pointsBadge: { backgroundColor: colors.ink, color: colors.onInk, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 16, fontWeight: '800', fontSize: 18 },
  foliageFrame: { borderWidth: 3, borderColor: colors.accentStrong, borderRadius: 32, padding: 2 },
  header: {
    backgroundColor: 'rgba(251, 249, 245, 0.76)',
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    opacity: 1,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerIconButton: {
    width: 48,
    height: 48,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBrand: {
    flexShrink: 1,
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
