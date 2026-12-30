import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';

import { PlantPhoto } from '../../components/PlantPhoto';
import { closeHealthSheet, openProfileSheet, useShellUi, type HealthSheetTarget } from '../../components/shell/shellUiStore';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { colors } from '../../theme/tokens';
import { addPlantProgressPhoto, getGardensSnapshot, useGardenDetails } from '../gardens/store';
import type { GardenDetails, GardenPlant } from '../gardens/types';
import type { AnalysisPhoto } from '../plant-analysis/analysisService';
import { selectAnalysisPhoto, type PhotoSource } from '../plant-analysis/photoSelection';
import { plantPhotoPicker } from '../plant-analysis/usePlantPhotoRequest';
import { PRIVACY_POLICY_URL } from '../privacy/photoNotice';
import { HealthResult } from './HealthResult';
import { conditionTitles, getScanOffer } from './healthSchedule';
import { recordHealth, refreshHealth, useHealth } from './healthStore';
import { analyzePlantHealth, buildHealthContext, deleteHealthAnalysis, listHealthAnalyses, PlantHealthError, redeemAnalysisCredit, syncPoints, type HealthAnalysis, type HealthKind } from './index';

const MAX_PHOTOS = 3;
const longDate = (value: string) => new Date(value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : 'Algo deu errado. Tente novamente.';

/** Rendered once in the root layout, like the other panels. */
export function HealthSheetHost() {
  const { healthSheet } = useShellUi();
  return healthSheet ? <HealthSheet target={healthSheet} /> : null;
}

function HealthSheet({ target }: { target: HealthSheetTarget }) {
  const garden = useGardenDetails(target.gardenId);
  const plant = garden?.plants.find((item) => item.id === target.plantId);
  const { latest } = useHealth();
  const [detail, setDetail] = useState<HealthAnalysis | undefined>(() => target.view === 'latest' ? latest[target.plantId] : undefined);
  const history = target.view === 'history';
  const title = target.view === 'scan' ? 'Escanear planta' : history && !detail ? 'Histórico de análises' : 'Análise da planta';
  return <BottomSheet closeLabel="Fechar análise" onClose={closeHealthSheet} onBack={history && detail ? () => setDetail(undefined) : undefined} bodyKey={detail?.requestId}
    header={<View style={styles.copy}><Text accessibilityRole="header" style={styles.title}>{title}</Text>{plant ? <Text numberOfLines={1} style={styles.caption}>{plant.name}</Text> : null}</View>}>
    {(dismiss) => !garden || !plant ? <Text style={styles.text}>Planta não encontrada.</Text>
      : target.view === 'scan' ? <ScanView garden={garden} plant={plant} dismiss={dismiss} />
      : detail ? <DetailView analysis={detail} onDeleted={() => { if (history) setDetail(undefined); else dismiss(); }} />
      : <HistoryView plantId={plant.id} onOpen={setDetail} />}
  </BottomSheet>;
}

/** Same id for every retry of the same photos, so a lost answer is never charged twice. */
type Attempt = { requestId: string; kind: HealthKind; photos: AnalysisPhoto[] };

function ScanView({ garden, plant, dismiss }: { garden: GardenDetails; plant: GardenPlant; dismiss: (then?: () => void) => void }) {
  const { userId, access, status } = useHealth();
  const [photos, setPhotos] = useState<AnalysisPhoto[]>([]);
  const [phase, setPhase] = useState<'idle' | 'selecting' | 'analyzing'>('idle');
  const [attempt, setAttempt] = useState<Attempt>();
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ analysis: HealthAnalysis; photoSaved: boolean }>();
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controller.current?.abort(); };
  }, []);

  if (result) return <>
    <HealthResult analysis={result.analysis} />
    <Text style={styles.caption}>{result.photoSaved ? 'A foto foi salva em Evolução.' : 'A análise foi salva, mas a foto não entrou em Evolução.'}</Text>
    <Button label="Concluir" onPress={() => dismiss()} />
  </>;
  if (status === 'off') return <Text style={styles.text}>A análise de saúde ainda não está disponível.</Text>;
  if (!userId) return <>
    <Text style={styles.text}>Entre na sua conta para analisar a planta por foto. Você tem {access?.freeRemaining ?? 5} análises grátis por mês.</Text>
    <Button label="Entrar ou criar conta" onPress={() => dismiss(() => openProfileSheet('account'))} />
  </>;
  if (!access) return status === 'error'
    ? <><Text style={styles.text}>Não foi possível consultar suas análises.</Text><Button label="Tentar novamente" onPress={() => { void refreshHealth(); }} /></>
    : <ActivityIndicator color={colors.ink} />;

  const offer = getScanOffer(access);
  const kind = attempt?.kind ?? offer.kind;

  const analyze = async (next: Attempt) => {
    if (busy.current) return;
    busy.current = true; setError(''); setAttempt(next); setPhase('analyzing');
    const abort = new AbortController();
    controller.current = abort;
    try {
      const analysis = await analyzePlantHealth({ requestId: next.requestId, kind: next.kind, photos: next.photos, plantRef: plant.id, context: buildHealthContext(plant, garden) }, abort.signal);
      recordHealth(userId, plant.id, analysis);
      const photoSaved = await addPlantProgressPhoto(garden.id, plant.id, next.photos[0].uri, { occurredAt: new Date().toISOString(), note: '' }).then(() => true, () => false);
      if (mounted.current) setResult({ analysis, photoSaved });
    } catch (cause) {
      if (!mounted.current) return;
      setError(messageOf(cause));
      const code = cause instanceof PlantHealthError ? cause.code : undefined;
      // These cannot work with the same photos, so the next try starts over.
      if (code && ['unusable-photo', 'image', 'conflict', 'no-free-scans', 'no-credits'].includes(code)) { setAttempt(undefined); setPhotos([]); }
    } finally {
      busy.current = false; controller.current = null;
      if (mounted.current) setPhase('idle');
      void refreshHealth();
    }
  };

  const pick = async (source: PhotoSource) => {
    if (busy.current) return;
    busy.current = true; setError(''); setPhase('selecting');
    let next: AnalysisPhoto[] | undefined;
    try {
      const photo = await selectAnalysisPhoto(plantPhotoPicker, source);
      if (photo) next = offer.kind === 'complete' && !attempt ? [...photos, photo] : [photo];
    } catch (cause) { if (mounted.current) setError(messageOf(cause)); }
    busy.current = false;
    if (!mounted.current) return;
    setPhase('idle');
    if (!next) return;
    setPhotos(next); setAttempt(undefined);
    if (offer.kind === 'basic') await analyze({ requestId: Crypto.randomUUID(), kind: 'basic', photos: next });
  };

  const thumbs = photos.length ? <View style={styles.photos}>{photos.map((photo, index) => <PlantPhoto key={photo.uri + index} uri={photo.uri} compact style={photos.length === 1 ? styles.photo : styles.thumb} label={`Foto ${index + 1} para análise`} />)}</View> : null;

  if (phase === 'analyzing') return <>
    {thumbs}
    <View accessible accessibilityLiveRegion="polite" style={styles.progress}><ActivityIndicator color={colors.ink} /><Text style={styles.heading}>Analisando planta…</Text></View>
    <Button label="Cancelar" variant="secondary" onPress={() => controller.current?.abort()} />
  </>;

  const selecting = phase === 'selecting';
  if (!offer.available && !attempt) return <>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <CreditsView />
  </>;
  const canAdd = !attempt && (kind === 'basic' || photos.length < MAX_PHOTOS);
  return <>
    {thumbs}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {attempt ? <>
      <Button label="Tentar novamente" icon="refresh" disabled={selecting} onPress={() => { void analyze(attempt); }} />
      <Button label="Escolher outra foto" variant="secondary" disabled={selecting} onPress={() => { setAttempt(undefined); setPhotos([]); setError(''); }} />
    </> : <>
      {!photos.length ? <Text style={styles.text}>{kind === 'basic'
        ? 'Fotografe a planta com boa luz. Se houver uma folha estranha, chegue perto dela.'
        : `Análise completa, com evolução e plano de cuidado. Use até ${MAX_PHOTOS} fotos: a planta inteira e as folhas de perto.`}</Text> : null}
      {photos.length ? <Button label={photos.length === 1 ? 'Analisar 1 foto' : `Analisar ${photos.length} fotos`} icon="scan-outline" disabled={selecting}
        onPress={() => { void analyze({ requestId: Crypto.randomUUID(), kind, photos }); }} /> : null}
      {canAdd ? <View style={styles.actions}>
        <Button label={photos.length ? 'Outra foto' : 'Tirar foto'} icon="camera-outline" variant={photos.length ? 'soft' : 'primary'} disabled={selecting} onPress={() => { void pick('camera'); }} style={styles.action} />
        <Button label="Galeria" icon="images-outline" variant="soft" disabled={selecting} onPress={() => { void pick('gallery'); }} style={styles.action} />
      </View> : null}
    </>}
    <Text style={styles.caption}>{offer.label}. Se a análise falhar, nada é descontado.</Text>
    <View style={styles.notice}>
      <Ionicons name="shield-checkmark-outline" size={20} color={colors.accent} />
      <Text style={[styles.caption, styles.copy]}>A foto vai ao Gemini, do Google, sem a localização, e o Google pode usá-la para melhorar os serviços dele. O Gardenfy guarda só o resultado. <Text accessibilityRole="link" onPress={() => { void Linking.openURL(PRIVACY_POLICY_URL).catch(() => undefined); }} style={styles.link}>Política de privacidade</Text></Text>
    </View>
  </>;
}

/** Shown when the free scans are over and there is no credit left. */
function CreditsView() {
  const { access } = useHealth();
  const [phase, setPhase] = useState<'syncing' | 'idle' | 'redeeming'>('syncing');
  const [error, setError] = useState('');
  const requestId = useRef<string | undefined>(undefined);
  useEffect(() => {
    let active = true;
    syncPoints(getGardensSnapshot().rewards).then(refreshHealth)
      .catch((cause) => { if (active) setError(messageOf(cause)); })
      .finally(() => { if (active) setPhase('idle'); });
    return () => { active = false; };
  }, []);
  if (!access) return null;
  const missing = access.pointsPerCredit - access.points;
  const redeem = async () => {
    setPhase('redeeming'); setError('');
    // Kept until there is an answer: repeating it after a lost connection does not spend twice.
    requestId.current ??= Crypto.randomUUID();
    try {
      const outcome = await redeemAnalysisCredit(requestId.current);
      requestId.current = undefined;
      if (outcome !== 'redeemed') setError(outcome === 'monthly-limit' ? 'Você já fez todas as trocas deste mês.' : outcome === 'insufficient-points' ? 'Seus pontos não são suficientes.' : 'A troca ainda não está disponível.');
      await refreshHealth();
    } catch (cause) { setError(messageOf(cause)); }
    setPhase('idle');
  };
  return <>
    <Text style={styles.heading}>Você usou as análises grátis deste mês</Text>
    <Text style={styles.text}>Elas voltam em {longDate(access.renewsAt)}. Antes disso, troque pontos por um crédito e faça uma análise completa.</Text>
    <View style={styles.wallet}>
      <Ionicons name="wallet-outline" size={24} color={colors.ink} />
      <View style={styles.copy}>
        <Text style={styles.heading}>{phase === 'syncing' ? 'Consultando pontos…' : `${access.points} ${access.points === 1 ? 'ponto' : 'pontos'}`}</Text>
        <Text style={styles.caption}>{access.redeemsRemaining === 0 ? 'Você já fez todas as trocas deste mês.'
          : missing > 0 ? `Faltam ${missing} para 1 crédito. Regue as plantas no dia para ganhar mais.`
          : `Você ainda pode trocar ${access.redeemsRemaining}x este mês.`}</Text>
      </View>
    </View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Button label={`Trocar ${access.pointsPerCredit} pontos por 1 crédito`} busy={phase === 'redeeming'} disabled={phase !== 'idle' || missing > 0 || access.redeemsRemaining === 0} onPress={() => { void redeem(); }} />
  </>;
}

function HistoryView({ plantId, onOpen }: { plantId: string; onOpen: (analysis: HealthAnalysis) => void }) {
  const [items, setItems] = useState<HealthAnalysis[]>();
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let active = true;
    listHealthAnalyses(plantId).then((list) => { if (active) setItems(list); }, (cause) => { if (active) setError(messageOf(cause)); });
    return () => { active = false; };
  }, [plantId, tries]);
  if (error) return <><Text accessibilityRole="alert" style={styles.error}>{error}</Text><Button label="Tentar novamente" onPress={() => { setError(''); setTries(tries + 1); }} /></>;
  if (!items) return <ActivityIndicator color={colors.ink} />;
  if (!items.length) return <Text style={styles.text}>Nenhuma análise salva.</Text>;
  return <>{items.map((item) => <Pressable key={item.requestId} accessibilityRole="button" onPress={() => onOpen(item)} style={({ pressed }) => [styles.historyRow, pressed && styles.pressed]}>
    <View style={styles.copy}>
      <Text style={styles.heading}>{conditionTitles[item.condition]}</Text>
      <Text style={styles.caption}>{longDate(item.generatedAt)} · {item.kind === 'complete' ? 'Análise completa' : 'Análise básica'}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color={colors.ink} />
  </Pressable>)}</>;
}

function DetailView({ analysis, onDeleted }: { analysis: HealthAnalysis; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => {
    setBusy(true); setError('');
    try { await deleteHealthAnalysis(analysis.requestId); await refreshHealth(); onDeleted(); }
    catch (cause) { setError(messageOf(cause)); setBusy(false); }
  };
  return <>
    <HealthResult analysis={analysis} />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {confirming ? <>
      <Text style={styles.text}>Excluir esta análise? Ela sai do histórico e não volta para o saldo.</Text>
      <Button label="Excluir análise" busy={busy} onPress={() => { void remove(); }} />
      <Button label="Manter" variant="secondary" disabled={busy} onPress={() => setConfirming(false)} />
    </> : <Button label="Excluir análise" icon="trash-outline" variant="secondary" onPress={() => setConfirming(true)} />}
  </>;
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  copy: { flex: 1, gap: 3 },
  heading: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  caption: { color: colors.text, fontSize: 13, lineHeight: 19 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 21 },
  photos: { flexDirection: 'row', gap: 8 },
  photo: { flex: 1, height: 220, borderRadius: 16 },
  thumb: { flex: 1, height: 110, borderRadius: 12 },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  action: { flexGrow: 1 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 },
  link: { color: colors.ink, fontWeight: '600', textDecorationLine: 'underline' },
  wallet: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16, backgroundColor: colors.surfaceMuted },
  historyRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pressed: { opacity: 0.7 },
});
