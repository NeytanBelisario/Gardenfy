import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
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

import { setShellMenuOpen, useShellUi } from './shellUiStore';
import { colors } from '../../theme/tokens';
import { AccountAvatar } from '../../features/account/AccountAvatar';
import { useAccount } from '../../features/account/AccountProvider';
import { accountClient } from '../../features/account/auth';
import { useGardensState } from '../../features/gardens/store';
import { gardenCareCount } from '../../features/gardens/careActivity';
import { getStreak, describeStreak } from '../../features/gardens/streak';
import { pointBalance } from '../../features/gardens/rewards';
import { showSuccessToast } from './successToastStore';

const COLORS = {
  primary: colors.ink,
  surfaceHigh: colors.surfaceWarmHigh,
  surfaceLow: colors.surfaceWarm,
  textMuted: '#6b7469',
  white: colors.surface,
  overlay: 'rgba(8, 18, 10, 0.55)',
  brandCream: '#fdf9f3',
} as const;

type AppHeaderProps = {
  title?: string;
  mode?: 'menu' | 'back';
  onPressLeading?: () => void;
  showAccountShortcut?: boolean;
};

const menuItems = [
  { label: 'Minha conta', icon: 'person-outline', route: '/account' },
  { label: 'Perfil e conquistas', icon: 'trophy-outline', route: '/profile' },
  { label: 'Notificações', icon: 'notifications-outline', route: '/profile', section: 'reminders' },
  { label: 'Seus dados e privacidade', icon: 'shield-checkmark-outline', route: '/privacy' },
  { label: 'Meus jardins', icon: 'leaf-outline', route: '/' },
  { label: 'Criar jardim', icon: 'add-circle-outline', route: '/gardens/new' },
  { label: 'Identificar por foto', icon: 'scan-outline', route: '/scan' },
  { label: 'AR · Em breve', icon: 'cube-outline', route: '/preview' },
] as const;

export function AppHeader({
  title = 'Gardenfy',
  mode = 'menu',
  onPressLeading,
  showAccountShortcut = false,
}: AppHeaderProps) {
  const router = useRouter();
  const { session } = useAccount();
  const { gardens, rewards } = useGardensState();
  const careCount = gardens.reduce((total, garden) => total + gardenCareCount(garden), 0);
  const { current } = getStreak(gardens);
  const points = Math.max(0, pointBalance(rewards));
  const [signingOut, setSigningOut] = useState(false);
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

    onPressLeading?.();
  };

  const handleCloseMenu = () => {
    animateClose();
  };

  const handleNavigate = (route: (typeof menuItems)[number]['route']) => {
    animateClose(() => router.push(route as never));
  };

  const handleProfilePress = () => {
    router.push(showAccountShortcut ? '/account' : '/profile');
  };

  const handleSignOut = async () => {
    if (!accountClient || signingOut) return;
    setSigningOut(true);
    try {
      const { error } = await accountClient.auth.signOut({ scope: 'local' });
      if (error) throw error;
      animateClose();
    } catch {
      showSuccessToast('Não foi possível sair', 'Confira sua conexão e tente novamente.', { tone: 'error' });
    } finally {
      setSigningOut(false);
    }
  };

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
              <Text accessibilityRole="header" style={styles.drawerHeadingText}>Meu perfil</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu" onPress={handleCloseMenu} style={styles.headerIconButton}>
                <Ionicons name="close" size={30} color={COLORS.primary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.drawerContent, { paddingBottom: insets.bottom + 24 }]}>
              <View style={styles.drawerProfileCard}>
                <View style={styles.drawerAvatar}>
                  <Image source={require('../../../assets/brand/gardenfy-mark.png')} style={styles.drawerMark} resizeMode="contain" accessibilityIgnoresInvertColors />
                </View>
                <View style={styles.drawerCopy}>
                  <Text style={styles.drawerName}>Seu progresso</Text>
                  <Text style={styles.drawerRole}>{careCount} {careCount === 1 ? 'cuidado registrado' : 'cuidados registrados'}</Text>
                  <Text style={styles.drawerRole}>Sequência atual · {describeStreak(current)}</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" onPress={() => animateClose(() => router.push('/rewards'))} style={styles.drawerItem}>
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
                  onPress={() => 'section' in item
                    ? animateClose(() => router.push({ pathname: '/profile', params: { section: item.section } }))
                    : handleNavigate(item.route)}
                >
                  <View style={styles.drawerItemIcon}>
                    <Ionicons name={item.icon} size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.drawerItemText}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            {session ? <View style={styles.drawerFooter}>
              <Pressable accessibilityRole="button" disabled={signingOut} onPress={() => { void handleSignOut(); }} style={styles.drawerItem}>
                <View style={[styles.drawerItemIcon, styles.logoutIcon]}><Ionicons name="log-out-outline" size={24} color={colors.danger} /></View>
                <Text style={[styles.drawerItemText, styles.logoutText]}>{signingOut ? 'Saindo…' : 'Sair da conta'}</Text>
              </Pressable>
            </View> : null}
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

        <Pressable accessibilityRole="button" accessibilityLabel={showAccountShortcut ? (session ? 'Gerenciar conta' : 'Entrar ou criar conta') : 'Abrir meu espaço'} style={showAccountShortcut ? styles.headerIconButton : styles.avatarWrap} onPress={handleProfilePress}>
          {showAccountShortcut ? <Ionicons name={session ? 'pencil-outline' : 'person-add-outline'} size={23} color={COLORS.primary} /> : <AccountAvatar size={40} />}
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
  drawerProfileCard: {
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    padding: 18,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    minHeight: 130,
  },
  drawerAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.brandCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerMark: {
    width: 34,
    height: 34,
  },
  drawerCopy: {
    flex: 1,
    gap: 7,
  },
  drawerName: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '900',
  },
  drawerRole: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 13,
    fontWeight: '700',
  },
  drawerSection: {
    gap: 12,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: COLORS.surfaceLow,
  },
  drawerItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: {
    flex: 1,
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  drawerFooter: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
    paddingTop: 24,
  },
  drawerHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 24 },
  drawerHeadingText: { flex: 1, color: colors.ink, fontSize: 24, fontWeight: '800' },
  drawerContent: { gap: 18 },
  pointsBadge: { backgroundColor: colors.ink, color: colors.onInk, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 16, fontWeight: '800', fontSize: 18 },
  logoutText: { color: colors.danger },
  logoutIcon: { backgroundColor: colors.dangerTint },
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
    width: 44,
    height: 44,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBrand: {
    flexShrink: 1,
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
