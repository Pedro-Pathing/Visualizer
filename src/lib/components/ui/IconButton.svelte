<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";

  interface Props extends HTMLButtonAttributes {
    /** Read by screen readers, and the tooltip unless `tooltip` is given. */
    label: string;
    /** A longer hover explanation than the label. */
    tooltip?: string;
    active?: boolean;
    size?: "sm" | "md";
  }

  let {
    label,
    tooltip,
    active = false,
    size = "md",
    class: className = "",
    type = "button",
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  title={tooltip ?? label}
  aria-label={label}
  aria-pressed={active || undefined}
  class={[
    "inline-flex shrink-0 items-center justify-center rounded-lg transition outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4",
    size === "sm" ? "size-7" : "size-8",
    active
      ? "bg-primary/10 text-primary"
      : "text-body hover:bg-body/10 hover:text-heading",
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</button>
