<script setup lang="ts">
import { ref, computed, markRaw } from "vue";
import { Map, DeckGLOverlay } from "~~/registry/map";
import { Card, CardContent } from "~/components/ui/card";
import { TileLayer } from "@deck.gl/geo-layers";
import { BitmapLayer } from "@deck.gl/layers";

const opacity = ref(1);
const _showLabels = ref(true);

// Example using satellite tiles
const layers = computed(() => [
  markRaw(
    new TileLayer({
      id: "tile-layer",
      data: "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{x}/{y}.jpg",
      minZoom: 0,
      maxZoom: 19,
      tileSize: 256,
      renderSubLayers: (props) => {
        const { west, south, east, north } = props.tile.bbox as {
          west: number;
          south: number;
          east: number;
          north: number;
        };
        return new BitmapLayer(props, {
          data: undefined,
          image: props.data,
          bounds: [west, south, east, north],
          opacity: opacity.value,
        });
      },
    }),
  ),
]);

const _exampleCode = `<TileLayer
  id='satellite-tiles'
  data='https://example.com/tiles/{z}/{x}/{y}.png'
  tileSize={256}
  minZoom={0}
  maxZoom={19}
  opacity={0.8}
/>`;
</script>

<template>
  <div class="flex flex-col gap-2 h-full">
    <!-- Controls -->
    <Card class="example-controls shrink-0">
      <CardContent class="p-4 space-y-4">
        <div class="space-y-2">
          <div class="flex justify-between">
            <span class="text-sm font-medium">Layer Opacity</span>
            <span class="text-sm text-muted-foreground"
              >{{ Math.round(opacity * 100) }}%</span
            >
          </div>
          <input
            v-model.number="opacity"
            type="range"
            min="0"
            max="1"
            step="0.1"
            class="w-full"
          />
        </div>
      </CardContent>
    </Card>

    <!-- Map -->
    <div class="flex-1 min-h-[200px] w-full rounded-lg overflow-hidden border">
      <Map :center="[8, 30]" :zoom="3" class="h-full">
        <DeckGLOverlay :layers="layers" :interleaved="true" />
      </Map>
    </div>
  </div>
</template>
