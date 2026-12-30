import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../../theme/tokens';
import { conditionTitles } from './healthSchedule';
import { AiBadge } from './healthUi';
import type { HealthAnalysis } from './types';

const trends = { improved: 'Parece melhor', stable: 'Parece estável', worse: 'Parece pior', unknown: 'Ainda sem comparação' } as const;
const moments = { today: 'Hoje', week: 'Nesta semana', month: 'Neste mês' } as const;

function Steps({ items }: { items: string[] }) {
  return <>{items.map((item) => <View key={item} style={styles.step}>
    <Ionicons name="checkmark-circle-outline" size={18} color={colors.accentStrong} /><Text style={styles.stepText}>{item}</Text>
  </View>)}</>;
}

export function HealthResult({ analysis }: { analysis: HealthAnalysis }) {
  return <>
    <View style={styles.block}>
      <AiBadge />
      <Text accessibilityRole="header" style={styles.title}>{conditionTitles[analysis.condition]}</Text>
      <Text style={styles.text}>{analysis.summary}</Text>
      <Text style={styles.caption}>{new Date(analysis.generatedAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })} · Não é um diagnóstico.</Text>
    </View>
    {analysis.evolution ? <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Evolução</Text>
      <Text style={styles.strong}>{trends[analysis.evolution.trend]}</Text>
      <Text style={styles.text}>{analysis.evolution.note}</Text>
    </View> : null}
    {analysis.issues.map((issue, index) => <View key={index} style={styles.card}>
      <View style={styles.issueHeader}>
        <Text accessibilityRole="header" style={[styles.heading, styles.shrink]}>{issue.title}</Text>
        <Text style={styles.likelihood}>{issue.likelihood === 'likely' ? 'Provável' : 'Possível'}</Text>
      </View>
      <Text style={styles.text}>{issue.evidence}</Text>
      <Text style={styles.strong}>O que fazer</Text>
      <Steps items={issue.actions} />
    </View>)}
    {analysis.plan ? <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>Plano de cuidado</Text>
      {(['today', 'week', 'month'] as const).map((when) => {
        const actions = analysis.plan?.filter((step) => step.when === when).map((step) => step.action) ?? [];
        return actions.length ? <View key={when} style={styles.moment}><Text style={styles.strong}>{moments[when]}</Text><Steps items={actions} /></View> : null;
      })}
    </View> : null}
    {analysis.seekHelp ? <View style={[styles.card, styles.help]}>
      <Text accessibilityRole="header" style={styles.heading}>Quando procurar ajuda</Text>
      <Text style={styles.text}>{analysis.seekHelp}</Text>
    </View> : null}
  </>;
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  card: { borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  help: { backgroundColor: colors.sunTint, borderColor: colors.sunTint },
  issueHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  shrink: { flexShrink: 1 },
  likelihood: { overflow: 'hidden', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: colors.surfaceMuted, color: colors.ink, fontSize: 12, fontWeight: '700' },
  strong: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  caption: { color: colors.text, fontSize: 13, lineHeight: 18 },
  moment: { gap: 6 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepText: { flex: 1, color: colors.textLead, fontSize: 15, lineHeight: 21 },
});
