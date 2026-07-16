<script setup lang="ts">
import { ref, computed, markRaw } from "vue";
import { Map, DeckGLOverlay } from "~~/registry/map";
import { Card, CardContent } from "~/components/ui/card";
import { MVTLayer } from "@deck.gl/geo-layers";

// Public, token-free vector tiles from OpenFreeMap (OpenStreetMap data).
// This is a TileJSON endpoint (MVTLayer resolves the {z}/{x}/{y} template from
// it), so it stays valid as OpenFreeMap rotates planet builds. Swap in your own
// MVT endpoint or a Mapbox URL + token in production.
const tileUrl = "https://tiles.openfreemap.org/planet";

const layerProps = ref({
  minZoom: 0,
  maxZoom: 14,
  lineWidth: 1,
  getLineColor: [120, 170, 255] as [number, number, number],
  getFillColor: [60, 90, 160, 80] as [number, number, number, number],
});

const layers = computed(() => [
  markRaw(
    new MVTLayer({
      id: "mvt-layer",
      data: tileUrl,
      minZoom: layerProps.value.minZoom,
      maxZoom: layerProps.value.maxZoom,
      getLineColor: layerProps.value.getLineColor,
      getFillColor: layerProps.value.getFillColor,
      getLineWidth: layerProps.value.lineWidth,
      lineWidthMinPixels: 1,
      pickable: true,
    }),
  ),
]);
</script>

<template>
  <div class="flex flex-col gap-2 h-full">
    <!-- Info Card -->
    <Card class="shrink-0">
      <CardContent class="p-3">
        <p class="text-xs text-muted-foreground">
          MVTLayer renders vector tiles (OpenStreetMap data via OpenFreeMap
          here). Point it at any MVT endpoint — or a Mapbox URL with your access
          token — in production.
        </p>
      </CardContent>
    </Card>

    <!-- Map -->
    <div class="flex-1 min-h-[200px] w-full rounded-lg overflow-hidden border">
      <Map :center="[-74.006, 40.7128]" :zoom="12" class="h-full">
        <DeckGLOverlay :layers="layers" :interleaved="true" />
      </Map>
    </div>
  </div>
</template>
