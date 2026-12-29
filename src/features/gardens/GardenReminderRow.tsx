import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, minTouch } from '../../theme/tokens';
import { enableReminders } from '../reminders/enableReminders';
import { getNotificationPermission, remindersSupported, type NotificationPermission } from '../reminders/scheduler';
import { useReminderSettings } from '../reminders/settings';

/** Per-garden switch for the daily digest, with a shortcut when reminders are off for the whole app. */
export function GardenReminderRow({ value, disabled, onChange }: { value: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  const settings = useReminderSettings();
  const [permission, setPermission] = useState<NotificationPermission>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (remindersSupported) getNotificationPermission().then(setPermission).catch(() => undefined);
  }, []);
  const appOff = remindersSupported && permission !== undefined && !(settings.enabled && permission === 'granted');
  const enable = () => {
    setFailed(false);
    enableReminders(settings).then(setPermission).catch(() => setFailed(true));
  };
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>Lembretes de rega</Text>
          <Text style={styles.hint}>{!remindersSupported ? 'Os avisos chegam no app Android.' : value ? 'As plantas deste jardim entram no aviso diário.' : 'Este jardim fica fora do aviso diário.'}</Text>
        </View>
        <Switch accessibilityLabel="Lembretes de rega deste jardim" value={value} disabled={disabled} onValueChange={onChange}
          trackColor={{ false: '#d5d9cf', true: '#8fbf86' }} thumbColor={value ? colors.ink : colors.surface} />
      </View>
      {value && appOff ? <View style={styles.notice}>
        <Text style={styles.noticeText}>{permission === 'denied' ? 'As notificações do Gardenfy estão bloqueadas no aparelho.' : 'Os lembretes estão desligados no app todo.'}</Text>
        <Pressable accessibilityRole="button" onPress={permission === 'denied' ? () => { Linking.openSettings().catch(() => undefined); } : enable} style={styles.link}>
          <Text style={styles.linkText}>{permission === 'denied' ? 'Abrir configurações' : 'Ativar lembretes'}</Text>
        </Pressable>
        {failed ? <Text accessibilityRole="alert" style={styles.error}>Não foi possível ativar. Tente novamente.</Text> : null}
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 14, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  copy: { flex: 1, gap: 2 },
  title: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  hint: { color: colors.text, fontSize: 13, lineHeight: 19 },
  notice: { paddingHorizontal: 12, paddingTop: 10, borderRadius: 12, backgroundColor: colors.sunTint },
  noticeText: { color: '#6b4a00', fontSize: 13, lineHeight: 19 },
  link: { alignSelf: 'flex-start', minHeight: minTouch, justifyContent: 'center' },
  linkText: { color: colors.ink, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  error: { color: colors.danger, fontSize: 13, paddingBottom: 10 },
});
