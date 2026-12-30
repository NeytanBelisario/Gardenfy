import { useSyncExternalStore } from 'react';

/** View shown first in the profile panel; null keeps it closed. */
export type ProfileSheetView = 'profile' | 'account';

/** What the agenda shows when it opens: garden filter, week and selected day, as YYYY-MM-DD. */
export type AgendaView = { gardenId?: string; week?: string; day?: string };

/** The garden panel creates a garden, or edits the one given. */
export type GardenSheetTarget = { gardenId?: string };

/** Photo analysis of one plant: a new scan, the last result or the saved ones. */
export type HealthSheetTarget = { gardenId: string; plantId: string; view: 'scan' | 'latest' | 'history' };

type ShellUiState = {
  menuOpen: boolean;
  profileSheet: ProfileSheetView | null;
  agenda: AgendaView | null;
  gardenSheet: GardenSheetTarget | null;
  healthSheet: HealthSheetTarget | null;
};

let state: ShellUiState = {
  menuOpen: false,
  profileSheet: null,
  agenda: null,
  gardenSheet: null,
  healthSheet: null,
};

let agendaToResume: AgendaView | null = null;

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function setShellMenuOpen(menuOpen: boolean) {
  if (state.menuOpen === menuOpen) {
    return;
  }

  state = {
    ...state,
    menuOpen,
  };
  emitChange();
}

function setProfileSheet(profileSheet: ProfileSheetView | null) {
  if (state.profileSheet === profileSheet) return;
  state = { ...state, profileSheet };
  emitChange();
}

/** Opens Perfil e configurações over the current screen. The panel lives in the root layout. */
export function openProfileSheet(view: ProfileSheetView = 'profile') {
  setProfileSheet(view);
}

export function closeProfileSheet() {
  setProfileSheet(null);
}

function setAgenda(agenda: AgendaView | null) {
  if (state.agenda === agenda) return;
  state = { ...state, agenda };
  emitChange();
}

/** Opens the care agenda over the current screen. The panel lives in the root layout. */
export function openAgendaSheet(view: AgendaView = {}) {
  setAgenda(view);
}

export function closeAgendaSheet() {
  setAgenda(null);
}

/** Kept while a plant opened from the agenda is on screen, so going back returns to the same place. */
export function rememberAgenda(view: AgendaView) {
  agendaToResume = view;
}

export function resumeAgenda() {
  if (agendaToResume) setAgenda(agendaToResume);
  agendaToResume = null;
}

function setGardenSheet(gardenSheet: GardenSheetTarget | null) {
  if (state.gardenSheet === gardenSheet) return;
  state = { ...state, gardenSheet };
  emitChange();
}

/** Opens the form to create a garden, or to edit `gardenId`. The panel lives in the root layout. */
export function openGardenSheet(gardenId?: string) {
  setGardenSheet({ gardenId });
}

export function closeGardenSheet() {
  setGardenSheet(null);
}

export function openHealthSheet(healthSheet: HealthSheetTarget) {
  state = { ...state, healthSheet };
  emitChange();
}

export function closeHealthSheet() {
  if (!state.healthSheet) return;
  state = { ...state, healthSheet: null };
  emitChange();
}

export function useShellUi() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
