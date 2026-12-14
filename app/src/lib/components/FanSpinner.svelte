<script>
  import { onDestroy } from 'svelte';

  export let rpm = 0;
  export let size = 120;

  let angle = 0;
  let el;
  let visibilityState;
  let timer;

  // Keep the rotor independent of the panel refresh rate. Reuse the current
  // angle when RPM changes and do no work while parked or hidden.
  function setRunning(running) {
    if (!running) {
      clearInterval(timer);
      timer = undefined;
    } else if (timer === undefined) {
      let prev = performance.now();
      timer = setInterval(() => {
        const now = performance.now();
        // Keep nine blades below half a blade spacing per frame at 6000 RPM
        // so slower paints don't make them appear stationary or reversed.
        const visualRpm = Math.min(rpm, 6000) / 120;
        angle = (angle + visualRpm * 360 * (now - prev) / 60000) % 360;
        prev = now;
        el.style.transform = `rotate(${angle}deg)`;
      }, 1000 / 18);
    }
  }

  $: setRunning(visibilityState === 'visible' && rpm > 0);
  onDestroy(() => clearInterval(timer));
</script>

<svelte:document bind:visibilityState />

<svg width={size} height={size} viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="47" class="housing" />
  <circle cx="50" cy="50" r="41" class="ring" />
  <g bind:this={el} style="transform-origin: 50px 50px">
    {#each Array(9) as _, i}
      <path
        d="M50 50 Q56 30 50 14 Q44 26 44 38 Z"
        class="blade"
        transform="rotate({i * 40} 50 50)"
      />
    {/each}
  </g>
  <!-- Hub is rotationally symmetric; kept outside the rotating group so its
       drop-shadow filter isn't re-rasterized on every frame. -->
  <circle cx="50" cy="50" r="9" class="hub" />
  <circle cx="50" cy="50" r="3.2" class="hub-dot" />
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
    fill: var(--green);
    filter: drop-shadow(0 0 3px var(--green-glow));
  }
</style>
