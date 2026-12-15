<script lang="ts">
  import { untrack } from "svelte";
  import { Trash2 } from "@lucide/svelte";
  import type { SavedLocation } from "../../types";
  import {
    removeSavedLocation,
    updateSavedLocation,
  } from "../../model/commands";
  import { useProject } from "../../state/project.svelte";
  import { editingLocationId } from "../savedLocationDialog";
  import { showToast } from "../toast";
  import Button from "./ui/Button.svelte";
  import Modal from "./ui/Modal.svelte";
  import { fieldClass, labelClass } from "./ui/styles";

  const project = useProject();

  let name = $state("");
  /** Kept after closing so the close transition still has content to draw. */
  let shown = $state<SavedLocation | null>(null);

  let location = $derived(
    project.doc.savedLocations.find((entry) => entry.id === $editingLocationId),
  );

  // Start from the location's name each time the dialog opens. Only the open
  // request is tracked, so later edits to the document don't reset the field.
  $effect(() => {
    const id = $editingLocationId;
    if (!id) return;
    const current = untrack(() =>
      project.doc.savedLocations.find((entry) => entry.id === id),
    );
    if (!current) {
      editingLocationId.set(null);
      return;
    }
    shown = current;
    name = current.name;
  });

  // Close if the location disappears while open, e.g. by undo.
  $effect(() => {
    if ($editingLocationId && !location) editingLocationId.set(null);
  });

  let problem = $derived.by(() => {
    const trimmed = name.trim();
    if (!trimmed) return "Enter a name.";
    const taken = project.doc.savedLocations.some(
      (entry) => entry.id !== shown?.id && entry.name === trimmed,
    );
    return taken ? "A saved location already has this name." : null;
  });

  function close() {
    editingLocationId.set(null);
    shown = null;
  }

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (!location || problem) return;
    const trimmed = name.trim();
    if (trimmed !== location.name) {
      project.apply(updateSavedLocation(location.id, { name: trimmed }));
    }
    close();
  }

  // Paths copied the location's coordinates when it was picked, so removing it
  // leaves every end point where it is.
  function remove() {
    // Read before deleting: `location` is derived from the document, so it is
    // undefined once the location is gone.
    const target = location;
    if (!target) return;
    project.apply(removeSavedLocation(target.id));
    showToast(`Deleted "${target.name}"`);
    close();
  }

  function focus(node: HTMLInputElement) {
    node.focus();
    node.select();
  }
</script>

<Modal
  isOpen={location !== undefined}
  titleId="saved-location-title"
  panelClass="w-full max-w-sm mx-4 p-5"
  onClose={close}
>
  {#if shown}
    <form class="flex flex-col gap-4" onsubmit={save}>
      <div class="flex flex-col gap-1">
        <h2
          id="saved-location-title"
          class="text-base font-semibold text-heading"
        >
          Edit saved location
        </h2>
        <p class="font-mono text-sm text-body tabular-nums">
          ({shown.x.toFixed(2)}, {shown.y.toFixed(2)})
        </p>
      </div>

      <label class="flex flex-col gap-1">
        <span class={labelClass}>Name</span>
        <input
          use:focus
          class={fieldClass}
          bind:value={name}
          aria-invalid={problem !== null}
        />
        <span class={["text-xs", problem ? "text-danger" : "text-body"]}>
          {problem ?? "Deleting it doesn't move paths that end here."}
        </span>
      </label>

      <div class="flex items-center gap-2">
        <Button
          variant="ghost"
          class="mr-auto hover:text-danger!"
          onclick={remove}
        >
          <Trash2 class="size-4" /> Delete
        </Button>
        <Button variant="ghost" onclick={close}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={problem !== null}>
          Save
        </Button>
      </div>
    </form>
  {/if}
</Modal>
