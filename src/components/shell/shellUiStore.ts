import { useSyncExternalStore } from 'react';

type ShellUiState = {
  menuOpen: boolean;
  profileOpen: boolean;
};

let state: ShellUiState = {
  menuOpen: false,
  profileOpen: false,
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

/** Opens or closes Perfil e configurações, rendered by the screen header. */
export function setProfileSheetOpen(profileOpen: boolean) {
  if (state.profileOpen === profileOpen) return;
  state = { ...state, profileOpen };
  emitChange();
}

export function useShellUi() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
