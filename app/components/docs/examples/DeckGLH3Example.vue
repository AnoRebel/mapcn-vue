<script setup lang="ts">
import { ref, computed, markRaw } from "vue";
import { latLngToCell, gridDisk } from "h3-js";
import { Map, DeckGLOverlay } from "~~/registry/map";
import { Card, CardContent } from "~/components/ui/card";
import { H3HexagonLayer } from "@deck.gl/geo-layers";

// Generate a grid of H3 hexagons over San Francisco (matching the map view
// below) with deterministic sample counts. In production you would derive H3
// addresses from your own lat/lng data via `latLngToCell`.
const SF: [number, number] = [37.7749, -122.4194];
const centerCell = latLngToCell(SF[0], SF[1], 8);
const h3Data = gridDisk(centerCell, 4).map((hex, i) => ({
  hex,
  // Smooth pseudo-random spread so the elevation/color gradient reads clearly.
  count: 50 + Math.round(250 * (0.5 + 0.5 * Math.sin(i * 1.3))),
}));

const coverage = ref(0.8);
const elevationScale = ref(100);

const layers = computed(() => [
  markRaw(
    new H3HexagonLayer({
      id: "h3-hexagon-layer",
      data: h3Data,
      getHexagon: (d) => d.hex,
      getElevation: (d) => d.count * 10,
      getFillColor: (d) => [255, Math.max(0, 255 - d.count), 0],
      getLineColor: [255, 255, 255],
      lineWidthMinPixels: 1,
      elevationScale: elevationScale.value,
      coverage: coverage.value,
      extruded: true,
      pickable: true,
    }),
  ),
]);
</script>

<template>
  <div class="flex flex-col gap-2 h-full">
    <!-- Controls -->
    <Card class="example-controls shrink-0">
      <CardContent class="p-4 space-y-4">
        <div class="space-y-2">
          <div class="flex justify-between">
            <span class="text-sm font-medium">Hexagon Coverage</span>
            <span class="text-sm text-muted-foreground"
              >{{ Math.round(coverage * 100) }}%</span
            >
          </div>
          <input
            v-model.number="coverage"
            type="range"
            min="0.1"
            max="1"
            step="0.1"
            class="w-full"
          />
        </div>
        <div class="space-y-2">
          <div class="flex justify-between">
            <span class="text-sm font-medium">Elevation Scale</span>
            <span class="text-sm text-muted-foreground">{{
              elevationScale
            }}</span>
          </div>
          <input
            v-model.number="elevationScale"
            type="range"
            min="0"
            max="500"
            step="10"
            class="w-full"
          />
        </div>
      </CardContent>
    </Card>

    <!-- Map -->
    <div class="flex-1 min-h-[200px] w-full rounded-lg overflow-hidden border">
      <Map :center="[-122.4194, 37.7749]" :zoom="11.5" :pitch="45" class="h-full">
        <DeckGLOverlay :layers="layers" :interleaved="true" />
      </Map>
    </div>
  </div>
</template>
