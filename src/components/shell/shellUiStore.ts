import { useSyncExternalStore } from 'react';

/** View shown first in the profile panel; null keeps it closed. */
export type ProfileSheetView = 'profile' | 'account';

type ShellUiState = {
  menuOpen: boolean;
  profileSheet: ProfileSheetView | null;
};

let state: ShellUiState = {
  menuOpen: false,
  profileSheet: null,
};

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

export function useShellUi() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
