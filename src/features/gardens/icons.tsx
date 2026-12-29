import React from 'react';
import {
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from '@expo/vector-icons';

import { colors } from '../../theme/tokens';
import type { GardenIconName, GardenTone } from './iconNames';

export { gardenIconOptions, type GardenIconName } from './iconNames';

export const gardenIconLabels: Record<GardenIconName, string> = {
  'potted-plant': 'Broto', psychology: 'Natureza', eco: 'Folha', 'wb-sunny': 'Sol',
  'water-drop': 'Gota de água', 'energy-savings-leaf': 'Folha delicada', spa: 'Flor', 'filter-vintage': 'Flor ornamental',
  tulip: 'Tulipa', cactus: 'Cacto', tree: 'Árvore', palm: 'Palmeira',
};

export const gardenTones: Record<GardenTone, { label: string; background: string; icon: string }> = {
  leaf: { label: 'Verde', background: colors.leafTint, icon: colors.accentStrong },
  sun: { label: 'Amarelo', background: colors.sunTint, icon: colors.sun },
  water: { label: 'Azul', background: colors.waterTint, icon: colors.water },
  clay: { label: 'Terracota', background: colors.clayTint, icon: colors.terracotta },
  lilac: { label: 'Lilás', background: colors.aiTint, icon: colors.ai },
  stone: { label: 'Neutro', background: colors.surfaceWarmHigh, icon: colors.textLead },
};

/** Gardens without a chosen colour keep the look they always had. */
export function gardenToneColors(tone?: GardenTone) {
  return tone ? gardenTones[tone] : { background: colors.surfaceMuted, icon: colors.accent };
}

export function GardenIdentityIcon({
  icon,
  color,
  size = 30,
}: {
  icon: GardenIconName;
  color: string;
  size?: number;
}) {
  switch (icon) {
    case 'potted-plant':
      return <MaterialCommunityIcons name="sprout" size={size} color={color} />;
    case 'psychology':
      return <MaterialIcons name="psychology" size={size} color={color} />;
    case 'eco':
      return <MaterialIcons name="eco" size={size} color={color} />;
    case 'wb-sunny':
      return <Ionicons name="sunny-outline" size={size} color={color} />;
    case 'water-drop':
      return <Ionicons name="water-outline" size={size} color={color} />;
    case 'energy-savings-leaf':
      return <MaterialIcons name="energy-savings-leaf" size={size} color={color} />;
    case 'spa':
      return <MaterialIcons name="spa" size={size} color={color} />;
    case 'filter-vintage':
      return <MaterialIcons name="filter-vintage" size={size} color={color} />;
    case 'tulip':
      return <MaterialCommunityIcons name="flower-tulip" size={size} color={color} />;
    case 'cactus':
      return <MaterialCommunityIcons name="cactus" size={size} color={color} />;
    case 'tree':
      return <MaterialCommunityIcons name="tree" size={size} color={color} />;
    case 'palm':
      return <MaterialCommunityIcons name="palm-tree" size={size} color={color} />;
  }
}
