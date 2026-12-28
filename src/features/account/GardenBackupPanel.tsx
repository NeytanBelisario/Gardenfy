import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/ui/Button';
import { readBackupPhoto, saveBackupPhoto } from '../gardens/photoStorage';
import { exportGardenBackup, restoreGardenBackup, useGardensState } from '../gardens/store';
import { colors } from '../../theme/tokens';
import { accountClient } from './auth';

type BackupInfo = { revision: string; updated_at: string };
type Operation = 'save' | 'restore';

export function GardenBackupPanel({ userId, disabled }: { userId: string; disabled: boolean }) {
  const { gardens } = useGardensState();
  const [info, setInfo] = useState<BackupInfo | null>();
  const [unavailable, setUnavailable] = useState(false);
  const [confirmation, setConfirmation] = useState<Operation>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const running = useRef(false);

  const refresh = useCallback(async () => {
    if (!accountClient) return;
    setUnavailable(false);
    try {
      const { data, error } = await accountClient.from('garden_backups').select('revision,updated_at').eq('user_id', userId).maybeSingle<BackupInfo>();
      if (error) throw error;
      setInfo(data);
    } catch {
      setUnavailable(true);
    }
  }, [userId]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function run(operation: Operation) {
    if (!accountClient || info === undefined || running.current || disabled || unavailable) return;
    const client = accountClient;
    running.current = true;
    setBusy(true);
    setConfirmation(undefined);
    setMessage('');
    const checkAccount = async () => {
      const { data, error } = await client.auth.getSession();
      if (error || data.session?.user.id !== userId) throw new Error('A conta mudou. Abra o backup na conta que quer usar.');
    };
    try {
      await checkAccount();
      if (operation === 'save') {
        const payload = await exportGardenBackup(readBackupPhoto);
        const { error } = await client.rpc('save_garden_backup', {
          expected_user_id: userId, expected_revision: info?.revision ?? null, backup_payload: payload,
        });
        if (error) {
          if (error.code === '40001') {
            await refresh();
            throw new Error('A cópia mudou em outro aparelho. Confira a data antes de confirmar novamente.');
          }
          if (error.code === '23514') throw new Error('A cópia é grande demais. Seus jardins continuam no aparelho.');
          throw new Error('Não foi possível enviar a cópia. Confira a conexão e tente novamente.');
        }
        await refresh();
        setMessage('Cópia salva na sua conta.');
      } else if (info) {
        const { data, error } = await client.from('garden_backups').select('payload').eq('user_id', userId)
          .eq('revision', info.revision).maybeSingle<{ payload: unknown }>();
        if (error) throw new Error('Não foi possível baixar a cópia. Confira a conexão e tente novamente.');
        if (!data) {
          await refresh();
          throw new Error('A cópia mudou. Confira a data antes de restaurar.');
        }
        const count = await restoreGardenBackup(data.payload, saveBackupPhoto, checkAccount);
        setMessage(count === 0 ? 'Os jardins desta cópia já estão no aparelho.'
          : count === 1 ? '1 jardim restaurado.' : count + ' jardins restaurados.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível concluir. Seus dados locais foram preservados.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return <View style={styles.panel}>
    <Text accessibilityRole="header" style={styles.title}>Cópia dos jardins</Text>
    <Text style={styles.text}>Salve jardins, plantas, cuidados e fotos na sua conta para recuperar em outro aparelho.</Text>
    {unavailable ? <>
      <Text style={styles.text}>A cópia está indisponível. Seus jardins continuam no aparelho.</Text>
      <Button label="Consultar novamente" variant="soft" onPress={refresh} disabled={disabled || busy} />
    </> : info === undefined ? <Text style={styles.text}>Consultando sua cópia…</Text> : <>
      <Text style={styles.text}>{info ? 'Última cópia: ' + new Date(info.updated_at).toLocaleString('pt-BR') : 'Você ainda não tem uma cópia na nuvem.'}</Text>
      {confirmation ? <>
        <Text style={styles.text}>{confirmation === 'save'
          ? info ? 'Esta operação substitui a cópia anterior pelos jardins deste aparelho.' : 'Os jardins deste aparelho serão enviados para esta conta.'
          : 'Só serão adicionados jardins que ainda não existem neste aparelho.'}</Text>
        <Button label={confirmation === 'save' ? 'Confirmar envio' : 'Confirmar restauração'} onPress={() => run(confirmation)} disabled={disabled || busy} />
        <Button label="Cancelar" variant="soft" onPress={() => setConfirmation(undefined)} disabled={disabled || busy} />
      </> : <>
        <Button label="Salvar cópia na conta" icon="cloud-upload-outline" variant="secondary" disabled={disabled || busy || !gardens.length}
          onPress={() => { setMessage(''); setConfirmation('save'); }} />
        {info ? <Button label="Restaurar jardins" icon="cloud-download-outline" variant="secondary" disabled={disabled || busy}
          onPress={() => { setMessage(''); setConfirmation('restore'); }} /> : null}
      </>}
    </>}
    {busy ? <Text accessibilityLiveRegion="polite" style={styles.text}>Preparando a cópia…</Text> : null}
    {message ? <Text accessibilityLiveRegion="polite" style={styles.text}>{message}</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
});
