import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SuccessToastHost } from '../components/shell/SuccessToastHost';
import { AppErrorScreen } from '../components/shell/AppErrorScreen';
import { ReminderSync } from '../features/reminders/ReminderSync';
import { CareAgendaSheetHost } from '../features/gardens/CareAgendaSheet';
import { GardenSheetHost } from '../features/gardens/GardenSheet';
import { CareEstimateSync } from '../features/gardens/CareEstimateSync';
import { GardensBootstrap } from '../features/gardens/GardensBootstrap';
import { initMonitoring, withMonitoring } from '../features/monitoring/monitoring';
import { colors } from '../theme/tokens';
import { AccountProvider } from '../features/account/AccountProvider';
import { ProfileSheetHost } from '../features/account/ProfileSheet';
import { HealthSheetHost } from '../features/plant-health/HealthSheet';
import { HealthSync } from '../features/plant-health/healthStore';

initMonitoring();

// Erros de renderização nas telas caem aqui (expo-router), sem fechar o app.
export const ErrorBoundary = AppErrorScreen;

function AppLayout() {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'android') NavigationBar.setStyle('light');
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <AccountProvider><GardensBootstrap><Slot /><ProfileSheetHost /><CareAgendaSheetHost /><GardenSheetHost /><HealthSheetHost /><HealthSync /></GardensBootstrap></AccountProvider>
      {Platform.OS === 'android' && !keyboardVisible ? <View accessible={false} style={[styles.systemInset, { height: insets.bottom }]} /> : null}
      <SuccessToastHost />
      <ReminderSync />
      <CareEstimateSync />
    </View>
  );
}

export default withMonitoring(AppLayout);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  systemInset: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.background, pointerEvents: 'none' },
});
