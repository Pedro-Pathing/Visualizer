<script lang="ts">
  import { Pencil } from "@lucide/svelte";
  import { editSavedLocation } from "../../lib/savedLocationDialog";
  import { useProject } from "../../state/project.svelte";
  import IconButton from "../../lib/components/ui/IconButton.svelte";
  import { sortLocationsByName } from "../../utils/savedLocations";

  const project = useProject();

  /** Same order as the end point dropdown. */
  let sorted = $derived(sortLocationsByName(project.doc.savedLocations));
</script>

<div class="flex flex-col gap-px">
  {#each sorted as location (location.id)}
    <div
      class="group flex h-7 items-center gap-2 rounded-md pl-2 text-sm text-body hover:bg-body/8"
    >
      <span class="min-w-0 flex-1 truncate" title={location.name}>
        {location.name}
      </span>
      <!-- The button takes the coordinates' place on hover or focus, so the name keeps its width. -->
      <span
        class="pr-2 font-mono text-xs tabular-nums group-focus-within:hidden group-hover:hidden"
      >
        {location.x.toFixed(1)}, {location.y.toFixed(1)}
      </span>
      <div
        class="flex w-0 overflow-hidden group-focus-within:w-auto group-hover:w-auto"
      >
        <IconButton
          label={`Edit "${location.name}"`}
          size="sm"
          onclick={() => editSavedLocation(location.id)}
        >
          <Pencil />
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
