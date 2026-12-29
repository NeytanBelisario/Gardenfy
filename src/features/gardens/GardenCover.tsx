import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { PlantPhoto } from '../../components/PlantPhoto';
import { GardenIdentityIcon, gardenToneColors } from './icons';
import { plantPhotos } from './photoStorage';
import type { GardenIconName, GardenTone } from './iconNames';

type CoverSource = { imageUrl: string; iconCover?: boolean; plants: { imageUrl: string }[] };

/** The person's photo, then the first plant photo; empty when the icon is the cover. */
export function gardenCoverPhoto(garden: CoverSource) {
  if (garden.iconCover) return '';
  return garden.imageUrl || garden.plants.find((plant) => plant.imageUrl)?.imageUrl || '';
}

export function GardenCover({ garden, label, iconSize = 48, style }: {
  garden: CoverSource & { icon: GardenIconName; tone?: GardenTone };
  label: string;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const photo = gardenCoverPhoto(garden);
  const tone = gardenToneColors(garden.tone);
  if (photo) return <PlantPhoto uri={plantPhotos.resolve(photo)} compact style={style} label={label} />;
  return <View style={[styles.icon, { backgroundColor: tone.background }, style]}><GardenIdentityIcon icon={garden.icon} size={iconSize} color={tone.icon} /></View>;
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
