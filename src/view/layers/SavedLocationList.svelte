<script lang="ts">
  import { Pencil, X } from "@lucide/svelte";
  import type { SavedLocation } from "../../types";
  import {
    removeSavedLocation,
    updateSavedLocation,
  } from "../../model/commands";
  import { promptDialog } from "../../lib/dialog";
  import { useProject } from "../../state/project.svelte";
  import IconButton from "../../lib/components/ui/IconButton.svelte";

  const project = useProject();

  async function rename(location: SavedLocation) {
    const others = new Set(
      project.doc.savedLocations
        .filter((entry) => entry.id !== location.id)
        .map((entry) => entry.name),
    );
    const name = await promptDialog({
      title: "Rename location",
      value: location.name,
      confirmLabel: "Rename",
      validate: (value) =>
        !value.trim()
          ? "Enter a name."
          : others.has(value.trim())
            ? "A saved location already has this name."
            : null,
    });
    if (name && name !== location.name) {
      project.apply(updateSavedLocation(location.id, { name }));
    }
  }
</script>

<div class="flex flex-col gap-px">
  {#each project.doc.savedLocations as location (location.id)}
    <div
      class="group flex h-7 items-center gap-2 rounded-md pl-2 text-sm text-body hover:bg-body/8"
    >
      <span class="min-w-0 flex-1 truncate" title={location.name}>
        {location.name}
      </span>
      <!-- The buttons take the coordinates' place on hover or focus, so the name keeps its width. -->
      <span
        class="pr-2 font-mono text-xs tabular-nums group-focus-within:hidden group-hover:hidden"
      >
        {location.x.toFixed(1)}, {location.y.toFixed(1)}
      </span>
      <div
        class="flex w-0 overflow-hidden group-focus-within:w-auto group-hover:w-auto"
      >
        <IconButton
          label={`Rename "${location.name}"`}
          size="sm"
          onclick={() => rename(location)}
        >
          <Pencil />
        </IconButton>
        <IconButton
          label={`Delete "${location.name}"`}
          size="sm"
          class="hover:text-danger!"
          onclick={() => project.apply(removeSavedLocation(location.id))}
        >
          <X />
        </IconButton>
      </div>
    </div>
  {/each}
  {#if project.doc.savedLocations.length === 0}
    <p class="px-2 py-1 text-xs text-body">
      No saved locations. Use the bookmark beside a path's end point to save
      one.
    </p>
  {/if}
</div>
