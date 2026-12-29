export const gardenIconOptions = [
  'potted-plant',
  'psychology',
  'eco',
  'wb-sunny',
  'water-drop',
  'energy-savings-leaf',
  'spa',
  'filter-vintage',
  'tulip',
  'cactus',
  'tree',
  'palm',
] as const;

export type GardenIconName = (typeof gardenIconOptions)[number];

/** Used when saved data names an icon this version does not know. */
export const DEFAULT_GARDEN_ICON: GardenIconName = 'potted-plant';

export const gardenToneOptions = ['leaf', 'sun', 'water', 'clay', 'lilac', 'stone'] as const;

export type GardenTone = (typeof gardenToneOptions)[number];
