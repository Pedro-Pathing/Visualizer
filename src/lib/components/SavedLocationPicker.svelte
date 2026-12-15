<script lang="ts">
  import { ChevronDown, Pencil } from "@lucide/svelte";
  import type { SavedLocation } from "../../types";
  import { editSavedLocation } from "../savedLocationDialog";
  import IconButton from "./ui/IconButton.svelte";
  import { fieldClass, surfaceClass } from "./ui/styles";

  interface Props {
    locations: SavedLocation[];
    /** The location the end point sits on, if any. */
    selectedId?: string;
    /** Stops picking; editing stays available. */
    disabled?: boolean;
    disabledReason?: string;
    onPick: (id: string) => void;
  }

  let {
    locations,
    selectedId,
    disabled = false,
    disabledReason = "",
    onPick,
  }: Props = $props();

  let open = $state(false);
  let root = $state<HTMLElement>();
  let selected = $derived(locations.find((entry) => entry.id === selectedId));
  /** By name, ignoring case and with numbers in order ("Spot 2" before "Spot 10"). */
  let sorted = $derived(
    locations.toSorted((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    ),
  );

  const coordinates = (location: SavedLocation) =>
    `${location.x.toFixed(1)}, ${location.y.toFixed(1)}`;

  function onWindowPointerDown(event: PointerEvent) {
    if (open && !root?.contains(event.target as Node)) open = false;
  }
</script>

<svelte:window
  onpointerdown={onWindowPointerDown}
  onkeydown={(event) => {
    if (open && event.key === "Escape") {
      event.stopPropagation();
      open = false;
    }
  }}
/>

<div class="relative" bind:this={root}>
  <button
    type="button"
    class={[
      fieldClass,
      "flex items-center gap-2 text-left",
      !selected && "text-body",
    ]}
    aria-haspopup="listbox"
    aria-expanded={open}
    title={disabled ? disabledReason : "Set the end point to a saved location"}
    onclick={() => (open = !open)}
  >
    <span class="min-w-0 flex-1 truncate">
      {#if selected}
        {selected.name}
        <span class="font-mono text-xs text-body">
          ({coordinates(selected)})
        </span>
      {:else}
        End at a saved location…
      {/if}
    </span>
    <ChevronDown class="size-3.5 shrink-0 opacity-60" />
  </button>

  {#if open}
    <div
      class={[
        surfaceClass,
        "absolute top-full right-0 left-0 z-50 mt-1 flex max-h-60 flex-col gap-px overflow-y-auto bg-surface/95 p-1 text-sm shadow-lg",
      ]}
      role="listbox"
      aria-label="Saved locations"
    >
      {#if disabled && disabledReason}
        <p class="px-2 py-1 text-xs text-body">{disabledReason}</p>
      {/if}
      {#each sorted as location (location.id)}
        <div
          class={[
            "flex items-center rounded-lg transition hover:bg-body/10",
            location.id === selectedId && "bg-primary/10",
          ]}
        >
          <button
            type="button"
            role="option"
            aria-selected={location.id === selectedId}
            class="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-heading outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
            {disabled}
            onclick={() => {
              open = false;
              onPick(location.id);
            }}
          >
            <span class="min-w-0 flex-1 truncate">{location.name}</span>
            <span class="font-mono text-xs text-body tabular-nums">
              {coordinates(location)}
            </span>
          </button>
          <IconButton
            label={`Edit "${location.name}"`}
            size="sm"
            onclick={() => {
              open = false;
              editSavedLocation(location.id);
            }}
          >
            <Pencil />
          </IconButton>
        </div>
      {/each}
    </div>
  {/if}
</div>
