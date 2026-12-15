import { writable } from "svelte/store";

/** The saved location being edited, by id; the app-level host draws the dialog. */
export const editingLocationId = writable<string | null>(null);

/** Open the dialog that renames or deletes a saved location. */
export function editSavedLocation(id: string) {
  editingLocationId.set(id);
}
