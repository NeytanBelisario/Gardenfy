import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function AnalysisRedirect() {
  const { id, plantId } = useLocalSearchParams<{ id: string; plantId?: string }>();
  if (plantId) return <Redirect href={{ pathname: '/gardens/[id]/plants/[plantId]', params: { id, plantId, section: 'evolution' } }} />;
  return <Redirect href={{ pathname: '/gardens/[id]', params: { id, section: 'overview' } }} />;
}
