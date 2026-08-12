<script setup lang="ts">
const { buildInfo } = useRuntimeConfig().public;
// e.g. "v0.1.0 · 471d562" — or with a tag "v0.2.0-3-g471d562".
const versionLabel = `v${buildInfo.version} · ${buildInfo.describe}`;
const commitUrl =
  buildInfo.commit && buildInfo.commit !== "unknown"
    ? `https://github.com/AnoRebel/mapcn-vue/commit/${buildInfo.commit}`
    : "https://github.com/AnoRebel/mapcn-vue";
</script>

<template>
  <footer class="w-full py-6 border-t">
    <div
      class="w-full container flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground"
    >
      <div class="flex items-center gap-2 flex-wrap">
        <span class="font-medium text-foreground">mapcn-vue</span>
        <span class="text-muted-foreground/80">•</span>
        <span>
          Based on
          <a
            href="https://github.com/AnmolSaini16/mapcn"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline underline-offset-4"
          >
            mapcn
          </a>
          by
          <a
            href="https://github.com/AnmolSaini16"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline underline-offset-4"
          >
            Anmoldeep Singh
          </a>
        </span>
        <span class="text-muted-foreground/80">•</span>
        <span>
          Vue/Nuxt port by
          <a
            href="https://github.com/AnoRebel"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline underline-offset-4"
          >
            AnoRebel
          </a>
        </span>
        <span class="text-muted-foreground/80">•</span>
        <span>
          Inspired by
          <a
            href="https://mapcn-vue.geoql.in"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline underline-offset-4"
          >
            GeoQL
          </a>
          &amp;
          <a
            href="https://github.com/geoql/v-maplibre"
            target="_blank"
            rel="noopener noreferrer"
            class="font-medium text-foreground underline underline-offset-4"
          >
            v-maplibre
          </a>
        </span>
      </div>
      <div class="flex items-center gap-5">
        <NuxtLink to="/docs" class="hover:text-foreground transition-colors">
          Documentation
        </NuxtLink>
        <a
          href="https://github.com/AnoRebel/mapcn-vue"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-foreground transition-colors"
        >
          GitHub
        </a>
        <a
          :href="commitUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="font-mono text-xs text-muted-foreground/70 hover:text-foreground transition-colors"
          :title="`Built ${buildInfo.builtAt}`"
        >
          {{ versionLabel }}
        </a>
      </div>
    </div>
  </footer>
</template>
