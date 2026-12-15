/**
 * Hover text for the path buttons. The first line is the button's name; the
 * rest explains what it does. Browsers show the line break in the tooltip.
 */

export function disableTooltip(
  kind: "path" | "group",
  disabled: boolean,
  inDisabledGroup = false,
): string {
  if (disabled) {
    return kind === "group"
      ? "Enable group\nIts paths are kept but skipped by playback, collision checks and code export. Click to drive them again."
      : "Enable path\nIt's kept in the file but skipped by playback, collision checks and code export. Click to drive it again.";
  }
  if (inDisabledGroup) {
    return "Disable path\nIts group is disabled, so it's already skipped. This switch only affects this path once the group is enabled again.";
  }
  return kind === "group"
    ? "Disable group\nKeeps every path inside in the file, but playback, collision checks and code export skip them. The next enabled path starts where the last enabled one ends."
    : "Disable path\nKeeps it in the file, but playback, collision checks and code export skip it. The next enabled path starts where the last enabled one ends. Turn it back on any time.";
}

export function deletePathTooltip(onlyPath: boolean, locked: boolean): string {
  if (onlyPath) {
    return "Delete path\nA project needs at least one path, so this one can't be deleted. Disable it to skip it instead.";
  }
  if (locked) return "Delete path\nUnlock the path to delete it.";
  return "Delete path\nRemoves the path and its points. Undo (Ctrl+Z) brings it back. To keep it but skip it, disable it instead.";
}

export function lockPointTooltip(
  point: "end" | "point",
  locked: boolean,
  pathLocked: boolean,
): string {
  const name = point === "end" ? "end point" : "point";
  if (pathLocked) {
    return `${locked ? "Unlock" : "Lock"} ${name}\nThe whole path is locked. Unlock the path to change this.`;
  }
  return locked
    ? `Unlock ${name}\nLets this ${name} be dragged and typed over again.`
    : `Lock ${name}\nStops this ${name} from being dragged or typed over, so it can't move by accident.`;
}

export function saveLocationTooltip(savedAs: string | null): string {
  return savedAs
    ? `Saved as "${savedAs}"\nPick it from the dropdown below to end other paths here. Rename or delete it with its pencil.`
    : "Save location\nSaves this end point under a name. Pick it from the dropdown below to end other paths at exactly the same spot.";
}
