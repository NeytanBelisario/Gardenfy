import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { deletePlant, updatePlant } from './store';
import type { GardenDetails, GardenPlant } from './types';
import { colors } from '../../theme/tokens';

export type PlantManagementAction = {
  mode: 'edit' | 'delete';
  plant: GardenPlant;
};

export function PlantManagementDialog({ garden, action, onClose, onPlantDeleted }: {
  garden: GardenDetails;
  action: PlantManagementAction;
  onClose: () => void;
  onPlantDeleted: () => void;
}) {
  const plant = action.plant;
  const [mode, setMode] = useState(action.mode);
  const deleting = mode === 'delete';
  const deleteFromEdit = action.mode === 'edit';
  const [name, setName] = useState(plant.name);
  const [subtitle, setSubtitle] = useState(plant.subtitle);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const title = deleting ? 'Excluir planta' : 'Editar planta';

  const dismiss = () => { if (!busyRef.current) onClose(); };
  const cancel = () => {
    if (busyRef.current) return;
    if (deleting && deleteFromEdit) {
      setError(null);
      setMode('edit');
    } else onClose();
  };
  const save = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      if (deleting) {
        await deletePlant(garden.id, plant.id);
      } else {
        await updatePlant(garden.id, plant.id, { name, subtitle });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar. Tente novamente.');
      busyRef.current = false;
      setBusy(false);
      return;
    }
    onClose();
    if (deleting) onPlantDeleted();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={dismiss}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {deleting ? (
              <Text style={styles.text}>
                {`Excluir “${plant.name}” deste jardim? O histórico de cuidados e as fotos locais desta planta também serão removidos.`}
                {'\n\n'}Esta ação não pode ser desfeita.
              </Text>
            ) : (
              <>
                <Text style={styles.label}>Nome</Text>
                <TextInput accessibilityLabel="Nome da planta" style={styles.input} value={name} onChangeText={setName} editable={!busy} />
                <Text style={styles.label}>Descrição (opcional)</Text>
                <TextInput accessibilityLabel="Descrição da planta" style={styles.input} value={subtitle} onChangeText={setSubtitle} editable={!busy} multiline />
              </>
            )}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={deleting ? 'Confirmar exclusão' : 'Salvar alterações'} disabled={busy} accessibilityState={{ disabled: busy, busy }} onPress={save} style={[styles.primary, deleting && styles.destructive, busy && styles.disabled]}>
              <Text style={styles.primaryText}>{busy ? (deleting ? 'Excluindo...' : 'Salvando...') : deleting ? 'Confirmar exclusão' : 'Salvar alterações'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={cancel} style={styles.choice}>
              <Text style={styles.text}>Cancelar</Text>
            </Pressable>
            {deleteFromEdit && !deleting ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Excluir ${plant.name}`} disabled={busy}
                onPress={() => { setError(null); setMode('delete'); }} style={styles.deleteLink}>
                <Text style={styles.deleteText}>Excluir planta</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 480, maxHeight: '90%', backgroundColor: colors.background, borderRadius: 24 },
  content: { padding: 24, gap: 16 },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink },
  label: { fontWeight: '700', color: colors.ink },
  text: { color: colors.ink, fontSize: 16, lineHeight: 24 },
  input: { backgroundColor: colors.surfaceWarmHigh, padding: 16, borderRadius: 12, color: colors.ink, fontSize: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { padding: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.borderStrong },
  selected: { backgroundColor: '#c8ecc1', borderColor: colors.ink },
  primary: { padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: colors.ink },
  destructive: { backgroundColor: colors.danger },
  primaryText: { color: colors.onInk, fontWeight: '700', fontSize: 16 },
  deleteLink: { minHeight: 48, alignSelf: 'center', justifyContent: 'center', padding: 12 },
  deleteText: { color: colors.danger, fontSize: 14, fontWeight: '700' },
  error: { color: colors.danger },
  disabled: { opacity: 0.6 },
});
