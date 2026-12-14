<script>
  export let running = false;
  export let size = 120;
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="47" class="housing" />
  <circle cx="50" cy="50" r="41" class="ring" />
  <g>
    {#each Array(9) as _, i}
      <path
        d="M50 50 Q56 30 50 14 Q44 26 44 38 Z"
        class="blade"
        transform="rotate({i * 40} 50 50)"
      />
    {/each}
  </g>
  <circle cx="50" cy="50" r="9" class="hub" />
  <circle cx="50" cy="50" r="3.2" class="hub-dot" class:running />
</svg>

<style>
  .housing {
    fill: #101315;
    stroke: var(--panel-edge-hi);
    stroke-width: 1.5;
  }

  .ring {
    fill: none;
    stroke: #1d2327;
    stroke-width: 1;
  }

  .blade {
    fill: #2a3238;
    stroke: #39434a;
    stroke-width: 0.6;
  }

  .hub {
    fill: #171c1f;
    stroke: var(--green-dim);
    stroke-width: 1.2;
  }

  .hub-dot {
    fill: var(--ink-faint);
  }

  .hub-dot.running {
    fill: var(--green);
  }
</style>
