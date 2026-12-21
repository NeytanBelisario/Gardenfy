import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '../../components/ui/Button';
import { PlantPhoto } from '../../components/PlantPhoto';
import { colors } from '../../theme/tokens';
import { selectAnalysisPhoto, type PhotoSource } from '../plant-analysis/photoSelection';
import { plantPhotoPicker } from '../plant-analysis/usePlantPhotoRequest';
import { addPlantProgressPhoto, updatePlantProgressPhoto, deletePlantProgressPhoto } from './store';
import { careDateFields, parseCareDateFields } from './plantHistory';
import { plantPhotos } from './photoStorage';
import type { PlantProgressPhoto } from './types';

export function ProgressPhotoDialog({ gardenId, plantId, photo, deleting = false, onClose }: {
  gardenId: string; plantId: string; photo?: PlantProgressPhoto; deleting?: boolean; onClose: () => void;
}) {
  const original = careDateFields(photo?.occurredAt ?? new Date().toISOString());
  const [date, setDate] = useState(original.date);
  const [time, setTime] = useState(original.time);
  const [note, setNote] = useState(photo?.note ?? '');
  const [uri, setUri] = useState<string>();
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [error, setError] = useState('');
  const run = async (operation: () => Promise<void>) => {
    if (running.current) return;
    running.current = true; setBusy(true); setError('');
    try { await operation(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar. Tente novamente.'); }
    finally { running.current = false; setBusy(false); }
  };
  const select = (source: PhotoSource) => run(async () => {
    const selected = await selectAnalysisPhoto(plantPhotoPicker, source);
    if (selected) setUri(selected.uri);
  });
  const save = () => run(async () => {
    if (deleting && photo) await deletePlantProgressPhoto(gardenId, plantId, photo.id);
    else {
      const occurredAt = photo && date === original.date && time === original.time ? photo.occurredAt : parseCareDateFields(date, time);
      if (photo) await updatePlantProgressPhoto(gardenId, plantId, photo.id, { occurredAt, note });
      else {
        if (!uri) throw new Error('Escolha uma foto para registrar a evolução.');
        await addPlantProgressPhoto(gardenId, plantId, uri, { occurredAt, note });
      }
    }
    onClose();
  });
  const preview = photo ? plantPhotos.resolve(photo.uri) : uri;
  return <Modal transparent animationType="fade" onRequestClose={() => { if (!running.current) onClose(); }}>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.dialog} accessibilityViewIsModal>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>{deleting ? 'Excluir foto da evolução?' : photo ? 'Editar registro' : 'Registrar evolução'}</Text>
          {preview ? <PlantPhoto uri={preview} style={styles.photo} label="Foto do registro de evolução" /> : null}
          {deleting ? <Text style={styles.text}>O registro será removido do álbum. A foto principal da planta continua disponível quando usa a mesma imagem.</Text> : <>
            {!photo ? <View style={styles.actions}><Button label="Tirar foto" icon="camera-outline" disabled={busy} onPress={() => { void select('camera'); }} variant="soft" /><Button label="Galeria" icon="images-outline" disabled={busy} onPress={() => { void select('gallery'); }} variant="soft" /></View> : null}
            <Text style={styles.text}>Use fotos próprias da planta. Tente manter o mesmo ângulo e uma iluminação parecida a cada registro.</Text>
            <Text style={styles.label}>Data e hora da foto</Text>
            <View style={styles.actions}>
              <TextInput accessibilityLabel="Data da foto, DD/MM/AAAA" value={date} onChangeText={setDate} placeholder="DD/MM/AAAA" maxLength={10} editable={!busy} style={styles.input} />
              <TextInput accessibilityLabel="Hora da foto, HH:mm" value={time} onChangeText={setTime} placeholder="HH:mm" maxLength={5} editable={!busy} style={styles.input} />
            </View>
            <Text style={styles.label}>Sua observação</Text>
            <TextInput accessibilityLabel="Observação da evolução" value={note} onChangeText={setNote} maxLength={1000} editable={!busy} multiline placeholder="O que você percebeu na planta?" style={[styles.input, styles.note]} />
            <Text style={styles.text}>Foto e observação ficam salvas neste aparelho.</Text>
          </>}
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <Button label={deleting ? 'Confirmar exclusão' : 'Salvar registro'} busy={busy} onPress={() => { void save(); }} />
          <Button label="Cancelar" disabled={busy} variant="secondary" onPress={onClose} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(8,18,10,0.55)', padding: 16 },
  dialog: { maxHeight: '92%', width: '100%', maxWidth: 560, alignSelf: 'center', borderRadius: 24, backgroundColor: colors.background, overflow: 'hidden' },
  content: { padding: 20, gap: 16 },
  title: { color: colors.ink, fontSize: 23, fontWeight: '700' },
  text: { color: colors.text, fontSize: 14, lineHeight: 21 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  photo: { width: '100%', height: 180 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  input: { flexGrow: 1, minWidth: 90, minHeight: 48, padding: 12, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, color: colors.ink, backgroundColor: colors.surface, fontSize: 16 },
  note: { minHeight: 90, textAlignVertical: 'top' },
  error: { color: colors.danger, fontSize: 14 },
});
