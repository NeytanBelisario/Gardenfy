import { calendarDaysBetween, getWaterStatus } from './watering';
import type { GardenDetails, PlantCareType, PlantCareRecord } from './types';

export type AgendaEntry = {
  id: string;
  gardenId: string;
  plantId: string;
  gardenName: string;
  plantName: string;
  day: string;
  careType: PlantCareType;
  state: 'recorded' | 'overdue' | 'planned';
  reference?: 'custom' | 'species' | 'ai';
};

export function agendaDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function shiftAgendaDate(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

export function agendaWeekStart(date: Date) {
  return shiftAgendaDate(date, -((date.getDay() + 6) % 7));
}

/** Future entries assume each planned watering is completed and are rebuilt from actual records. */
export function buildCareAgenda(gardens: GardenDetails[], start: Date, days: number, now = new Date()): AgendaEntry[] {
  const entries: AgendaEntry[] = [];
  for (const garden of gardens) {
    for (const plant of garden.plants) {
      const identity = { gardenId: garden.id, plantId: plant.id, gardenName: garden.name, plantName: plant.name };
      for (const care of plant.history) {
        const offset = calendarDaysBetween(start, new Date(care.occurredAt));
        if (care.kind === 'care' && offset >= 0 && offset < days && Date.parse(care.occurredAt) <= now.getTime()) {
          entries.push({ ...identity, id: care.id, day: agendaDay(new Date(care.occurredAt)), careType: care.careType, state: 'recorded' });
        }
      }
      const status = getWaterStatus(plant, now);
      if (!status.plan || status.daysUntil === undefined) continue;
      const first = Math.max(0, status.daysUntil);
      const end = calendarDaysBetween(now, start) + days;
      for (let offset = first; offset < end; offset += status.plan.intervalDays) {
        const date = shiftAgendaDate(now, offset);
        if (calendarDaysBetween(start, date) < 0) continue;
        entries.push({
          ...identity, id: `water-${plant.id}-${agendaDay(date)}`, day: agendaDay(date), careType: 'water',
          state: offset === 0 && status.state === 'overdue' ? 'overdue' : 'planned',
          reference: status.plan.source === 'custom' ? 'custom' : status.plan.referenceSource === 'ai' ? 'ai' : 'species',
        });
      }
    }
  }
  return entries.sort((a, b) => a.day.localeCompare(b.day) || a.plantName.localeCompare(b.plantName, 'pt-BR'));
}

/** Most recent recorded care before a date, used to skip weeks without records. */
export function lastCareBefore(gardens: GardenDetails[], start: Date) {
  let last: Date | undefined;
  for (const plant of gardens.flatMap(garden => garden.plants)) {
    for (const entry of plant.history) {
      const date = new Date(entry.occurredAt);
      if (entry.kind === 'care' && calendarDaysBetween(date, start) > 0 && (!last || date > last)) last = date;
    }
  }
  return last;
}

export function careStatistics(gardens: GardenDetails[], now = new Date()) {
  const events = gardens.flatMap(garden => garden.plants.flatMap(plant => plant.history))
    .filter((entry): entry is PlantCareRecord => entry.kind === 'care' && Date.parse(entry.occurredAt) <= now.getTime());
  const thisWeek = events.filter(entry => {
    const days = calendarDaysBetween(new Date(entry.occurredAt), now);
    return days >= 0 && days < 7;
  });
  const photos = gardens.reduce((total, garden) => total + garden.plants.reduce((count, plant) => count + (plant.progressPhotos?.length ?? 0), 0), 0);
  return { total: events.length, water: thisWeek.filter(entry => entry.careType === 'water').length, fertilize: thisWeek.filter(entry => entry.careType === 'fertilize').length, photos };
}
