<script lang="ts">
  import {
    Bookmark,
    BookmarkPlus,
    Lock,
    LockOpen,
    Plus,
    Power,
    PowerOff,
    Trash2,
    X,
  } from "@lucide/svelte";
  import type { AtomicPath, BasePoint, Path, Settings } from "../../types";
  import { FIELD_SIZE } from "../../config";
  import { gridSize, showGrid, snapToGrid } from "../../stores";
  import {
    addSavedLocation,
    updatePathById,
    updatePoint,
  } from "../../model/commands";
  import { makeLocationId } from "../../utils/ids";
  import { promptDialog } from "../../lib/dialog";
  import { showToast } from "../../lib/toast";
  import {
    atomicSegments,
    flattenToAtomicSegments,
    isPathDisabled,
  } from "../../utils/pathTraversal";
  import { optimizeBlocker } from "../../lib/optimizer/optimizer";
  import { useEditor } from "../../state/editor.svelte";
  import { useProject } from "../../state/project.svelte";
  import Button from "../../lib/components/ui/Button.svelte";
  import { PATH_COLORS } from "../../utils/color";
  import ColorField from "../../lib/components/ui/ColorField.svelte";
  import IconButton from "../../lib/components/ui/IconButton.svelte";
  import { fieldClass, labelClass } from "../../lib/components/ui/styles";
  import HeadingControls from "../../lib/components/HeadingControls.svelte";
  import OptimizeButton from "../../lib/components/OptimizeButton.svelte";
  import {
    deletePathTooltip,
    disableTooltip,
    lockPointTooltip,
    saveLocationTooltip,
  } from "../pathTooltips";
  import SavedLocationPicker from "../../lib/components/SavedLocationPicker.svelte";

  interface Props {
    line: AtomicPath;
    settings: Settings;
  }

  let { line, settings }: Props = $props();

  const project = useProject();
  const editor = useEditor();

  let number = $derived(
    atomicSegments(project.doc.lines).findIndex((path) => path.id === line.id) +
      1,
  );
  let index = $derived(editor.selectedPointIndex);
  let step = $derived($snapToGrid && $showGrid ? $gridSize : 0.1);
  /** Skipped because a group around it is disabled, not by its own switch. */
  let inDisabledGroup = $derived(
    !line.disabled && isPathDisabled(project.doc.lines, line.id),
  );
  let isOnlyPath = $derived(atomicSegments(project.doc.lines).length <= 1);
  /** A through-curve's inner points replace its control points. */
  let throughPoints = $derived(
    line.throughPoints?.length ? line.throughPoints : null,
  );

  let optimizeBlockedBy = $derived.by(() => {
    const segment = flattenToAtomicSegments(
      project.doc.startPoint,
      project.doc.lines,
    ).find((entry) => entry.line.id === line.id);
    return segment ? optimizeBlocker(segment, settings) : "Path not found";
  });

  /** Every point in driving order; `index` is its point address (0 is the end). */
  let rows = $derived([
    ...(throughPoints ?? line.controlPoints).map((point, i) => ({
      index: i + 1,
      label: `${throughPoints ? "T" : "CP"}${i + 1}`,
      point: point as BasePoint,
    })),
    { index: 0, label: "End", point: line.endPoint as BasePoint },
  ]);

  /** Typing into one field merges into one undo step. */
  function edit(field: string, update: (path: Path) => Path) {
    project.apply(updatePathById(line.id, update), {
      coalesce: `${line.id}.${field}`,
    });
  }

  function movePoint(pointIndex: number, patch: Partial<BasePoint>) {
    project.apply(
      updatePoint({ kind: "path", lineId: line.id, index: pointIndex }, patch),
      {
        coalesce: `${line.id}.${pointIndex}.${Object.keys(patch).join()}`,
      },
    );
  }

  function toggleLock(pointIndex: number, point: BasePoint) {
    project.apply(
      updatePoint(
        { kind: "path", lineId: line.id, index: pointIndex },
        { locked: !point.locked },
      ),
    );
  }

  let savedLocations = $derived(project.doc.savedLocations);
  let endLocked = $derived(Boolean(line.locked || line.endPoint.locked));
  /** The saved location the end point sits on, if any. */
  let endMatch = $derived(findLocationAt(line.endPoint));

  function findLocationAt(point: BasePoint) {
    // Inputs show two decimals, so closer than that reads as the same place.
    return savedLocations.find(
      (location) =>
        Math.abs(location.x - point.x) < 0.005 &&
        Math.abs(location.y - point.y) < 0.005,
    );
  }

  async function saveEndLocation() {
    if (endMatch) {
      showToast(`Already saved as "${endMatch.name}"`);
      return;
    }
    const { x, y } = line.endPoint;
    const names = new Set(savedLocations.map((location) => location.name));
    const name = await promptDialog({
      title: "Save location",
      message: `Save (${x.toFixed(2)}, ${y.toFixed(2)}) to reuse as the end of other paths.`,
      value: `${line.name || `Path ${number}`} end`,
      confirmLabel: "Save",
      validate: (value) =>
        !value.trim()
          ? "Enter a name."
          : names.has(value.trim())
            ? "A saved location already has this name."
            : null,
    });
    if (!name) return;
    project.apply(addSavedLocation({ id: makeLocationId(), name, x, y }));
    showToast(`Saved "${name}"`, "success");
  }

  function useSavedLocation(id: string) {
    const location = savedLocations.find((entry) => entry.id === id);
    if (!location) return;
    editor.selectedPointIndex = 0;
    project.apply(
      updatePoint(
        { kind: "path", lineId: line.id, index: 0 },
        { x: location.x, y: location.y },
      ),
    );
  }

  const numberFrom = (input: HTMLInputElement) => {
    const value = parseFloat(input.value);
    return Number.isNaN(value) ? null : value;
  };
</script>

<div class="flex flex-col gap-3">
  <div class="flex items-end gap-2">
    <label class="flex min-w-0 flex-1 flex-col gap-1">
      <span class={labelClass}>Name</span>
      <input
        class={fieldClass}
        value={line.name || ""}
        placeholder={`Path ${number}`}
        disabled={line.locked}
        oninput={(event) =>
          edit("name", (path) => ({
            ...path,
            name: event.currentTarget.value,
          }))}
      />
    </label>
    <OptimizeButton
      label={optimizeBlockedBy ?? "Optimize this path"}
      disabled={optimizeBlockedBy !== null}
      onclick={() => editor.optimizeLines([line.id], settings)}
    />
    <IconButton
      label={line.disabled ? "Enable path" : "Disable path"}
      tooltip={disableTooltip("path", Boolean(line.disabled), inDisabledGroup)}
      active={Boolean(line.disabled)}
      onclick={() => editor.toggleDisabled([line.id])}
    >
      {#if line.disabled}<PowerOff />{:else}<Power />{/if}
    </IconButton>
    <IconButton
      label={isOnlyPath ? "At least one path must remain" : "Delete path"}
      tooltip={deletePathTooltip(isOnlyPath, Boolean(line.locked))}
      disabled={isOnlyPath || line.locked}
      class="hover:text-danger!"
      onclick={() => {
        editor.selectedPointIndex = 0;
        editor.deleteSelectedPoint();
      }}
    >
      <Trash2 />
    </IconButton>
  </div>

  <label class="flex flex-col gap-1">
    <span class={labelClass}>Wait after the path (ms)</span>
    <input
      class={fieldClass}
      type="number"
      min="0"
      step="100"
      value={line.waitAfterMs ?? 0}
      disabled={line.locked}
      oninput={(event) =>
        edit("wait", (path) => ({
          ...path,
          waitAfterMs: Math.max(0, Number(event.currentTarget.value) || 0),
        }))}
    />
  </label>

  <ColorField
    label="Color"
    value={line.color}
    presets={PATH_COLORS}
    disabled={line.locked}
    onchange={(color) => edit("color", (path) => ({ ...path, color }))}
  />

  <div class="flex flex-col gap-1.5">
    <div class="flex items-center justify-between">
      <span class={labelClass}>Points</span>
      {#if !throughPoints}
        <Button
          size="sm"
          variant="ghost"
          disabled={line.locked}
          title="Add control point (A)"
          onclick={() => editor.addControlPoint()}
        >
          <Plus class="size-3.5" /> Control point
        </Button>
      {/if}
    </div>

    <div
      class="grid grid-cols-[2.75rem_1fr_1fr_auto] items-center gap-x-2 gap-y-1"
    >
      {#each rows as row (row.index)}
        {@const locked = Boolean(line.locked || row.point.locked)}
        {@const selected = index === row.index}
        <span
          class={[
            "rounded-md py-1 text-center font-mono text-xs",
            selected ? "bg-primary/15 text-primary" : "text-body",
          ]}
        >
          {row.label}
        </span>
        {#each ["x", "y"] as const as axis (axis)}
          <input
            class={[
              fieldClass,
              "font-mono [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
            ]}
            type="number"
            min="0"
            max={FIELD_SIZE}
            {step}
            aria-label={`${row.label} ${axis.toUpperCase()}`}
            value={Number(row.point[axis].toFixed(2))}
            disabled={locked}
            onfocus={() => (editor.selectedPointIndex = row.index)}
            oninput={(event) => {
              const value = numberFrom(event.currentTarget);
              if (value !== null) movePoint(row.index, { [axis]: value });
            }}
          />
        {/each}
        <div class="flex">
          <IconButton
            label={row.point.locked ? "Unlock point" : "Lock point"}
            tooltip={lockPointTooltip(
              row.index === 0 ? "end" : "point",
              Boolean(row.point.locked),
              Boolean(line.locked),
            )}
            size="sm"
            active={Boolean(row.point.locked)}
            disabled={line.locked}
            onclick={() => toggleLock(row.index, row.point)}
          >
            {#if row.point.locked}<Lock />{:else}<LockOpen />{/if}
          </IconButton>
          {#if row.index > 0}
            <IconButton
              label={throughPoints
                ? "Delete through point"
                : "Delete control point"}
              size="sm"
              class="hover:text-danger!"
              disabled={locked}
              onclick={() => {
                editor.selectedPointIndex = row.index;
                editor.deleteSelectedPoint();
              }}
            >
              <X />
            </IconButton>
          {:else}
            <IconButton
              label={endMatch
                ? `Saved as "${endMatch.name}"`
                : "Save this location for reuse"}
              tooltip={saveLocationTooltip(endMatch?.name ?? null)}
              size="sm"
              active={Boolean(endMatch)}
              onclick={saveEndLocation}
            >
              {#if endMatch}<Bookmark />{:else}<BookmarkPlus />{/if}
            </IconButton>
          {/if}
        </div>
      {/each}
    </div>

    {#if savedLocations.length > 0}
      <SavedLocationPicker
        locations={savedLocations}
        selectedId={endMatch?.id}
        disabled={endLocked}
        disabledReason="Unlock the end point to move it to a saved location."
        onPick={useSavedLocation}
      />
    {/if}
  </div>

  <div class="flex flex-col gap-2">
    <span class={labelClass}>Heading</span>
    <div class="flex flex-wrap items-center gap-2 text-sm text-body">
      <HeadingControls
        heading={line.heading}
        locked={line.locked}
        onChange={(heading) =>
          edit("heading", (path) => ({ ...path, heading }))}
      />
    </div>
  </div>
</div>
