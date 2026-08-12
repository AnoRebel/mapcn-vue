import { ref, watch, onMounted, onUnmounted } from "vue";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Layer } from "@deck.gl/core";
import { useMap } from "./useMap";

// KNOWN UPSTREAM ISSUE (deck.gl + MapLibre GL JS v6):
// MapLibre v6 removed the internal `map.transform` property (Map now composes
// Camera instead of extending it). deck.gl's MapboxOverlay (@deck.gl/mapbox
// <= 9.3.10) still reads `map.transform.*` to sync the viewport, so on v6 it
// can throw "t.transform is undefined" and some overlays fail to render.
// There is no deck.gl release with v6 support yet — the try/catch below keeps
// the base map working when the overlay setup throws. Remove the guards once a
// v6-compatible deck.gl ships.
// Tracking: https://github.com/visgl/deck.gl/issues/10501 (+ #10502, #10503).

export interface UseDeckGLOverlayOptions {
  layers: Layer[];
  interleaved?: boolean;
}

export function useDeckGLOverlay(props: UseDeckGLOverlayOptions) {
  const { map, isLoaded, isStyleLoaded } = useMap();
  const overlayRef = ref<MapboxOverlay | null>(null);
  const isSetup = ref(false);

  const interleaved = () => props.interleaved ?? true;

  function setupOverlay() {
    if (!map.value || isSetup.value) return;

    try {
      // Create overlay with empty layers first — MapboxOverlay needs a
      // render frame to sync the map viewport. Without a valid viewport,
      // aggregation layers (Heatmap, Hexagon, etc.) can't build their
      // textures, causing "viewport is null" errors and broken rendering.
      const overlay = new MapboxOverlay({
        interleaved: interleaved(),
        layers: [],
        useDevicePixels: true,
      });

      map.value.addControl(overlay);
      overlayRef.value = overlay;
      isSetup.value = true;

      // Apply actual layers after the viewport is available
      requestAnimationFrame(() => {
        if (overlayRef.value) {
          overlayRef.value.setProps({ layers: props.layers });
        }
      });
    } catch {
      // deck.gl may throw assertion errors on some WebGL contexts;
      // retry once after a short delay
      setTimeout(() => {
        if (isSetup.value || !map.value) return;
        try {
          const overlay = new MapboxOverlay({
            interleaved: interleaved(),
            layers: [],
            useDevicePixels: true,
          });
          map.value.addControl(overlay);
          overlayRef.value = overlay;
          isSetup.value = true;

          requestAnimationFrame(() => {
            if (overlayRef.value) {
              overlayRef.value.setProps({ layers: props.layers });
            }
          });
        } catch {
          // silently fail – map still works without deck.gl overlay
        }
      }, 500);
    }
  }

  function cleanupOverlay() {
    if (!map.value || !isSetup.value || !overlayRef.value) return;

    try {
      map.value.removeControl(overlayRef.value);
    } catch {
      // ignore
    }

    overlayRef.value = null;
    isSetup.value = false;
  }

  function updateLayers() {
    if (!overlayRef.value) return;
    try {
      overlayRef.value.setProps({ layers: props.layers });
    } catch {
      // ignore deck.gl rendering errors
    }
  }

  // Wait for both map load AND style load before setting up overlay
  // This ensures the WebGL context is fully initialized
  function trySetup() {
    if (isLoaded.value && isStyleLoaded.value) {
      setupOverlay();
      return true;
    }
    return false;
  }

  onMounted(() => {
    if (!trySetup()) {
      const unwatch = watch(
        [isLoaded, isStyleLoaded],
        ([loaded, styleLoaded]) => {
          if (loaded && styleLoaded) {
            setupOverlay();
            unwatch();
          }
        },
      );
    }
  });

  onUnmounted(cleanupOverlay);

  // Layers are marked raw in examples to prevent Vue from deep-proxying
  // deck.gl internals. A shallow watch on the array reference is sufficient
  // because computed() returns a new array when reactive deps change.
  watch(() => props.layers, updateLayers);

  return { isSetup, overlayRef };
}
