import type { PhotoSource } from '../plant-analysis/photoSelection';

let pending: PhotoSource | undefined;

/** Asks the next identification screen to go straight to the camera or gallery. Not in the URL, so a reload does not repeat it. */
export function launchPhotoOnOpen(source: PhotoSource) {
  pending = source;
}

export function takePhotoLaunch() {
  const source = pending;
  pending = undefined;
  return source;
}
