import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function EvolutionRedirect() {
  const { id, plantId } = useLocalSearchParams<{ id: string; plantId: string }>();
  return <Redirect href={{ pathname: '/gardens/[id]/plants/[plantId]', params: { id, plantId, section: 'evolution' } }} />;
}
