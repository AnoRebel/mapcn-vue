<script setup lang="ts">
import { ref, computed } from "vue";
import { Copy, Check, ArrowRight } from "lucide-vue-next";
import { Button } from "~/components/ui/button";

const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl;

// Same package managers as the installation page, so the two views match.
const packageManagers = [
  { name: "npm", command: `npx shadcn-vue@latest add ${siteUrl}/maps/map.json` },
  { name: "yarn", command: `npx shadcn-vue@latest add ${siteUrl}/maps/map.json` },
  { name: "pnpm", command: `pnpm dlx shadcn-vue@latest add ${siteUrl}/maps/map.json` },
  { name: "bun", command: `bunx --bun shadcn-vue@latest add ${siteUrl}/maps/map.json` },
] as const;

const activePm = ref<(typeof packageManagers)[number]["name"]>("npm");

const installCommand = computed(
  () =>
    packageManagers.find((pm) => pm.name === activePm.value)?.command ??
    packageManagers[0].command,
);

const copied = ref(false);

function copy() {
  navigator.clipboard.writeText(installCommand.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>

<template>
  <div class="relative">
    <div class="absolute inset-x-0 -inset-y-32 -z-10 overflow-hidden">
      <div
        class="absolute inset-0 opacity-[0.3] dark:opacity-[0.15]"
        :style="{
          backgroundImage:
            'radial-gradient(circle, currentColor 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }"
      />
      <div
        class="absolute inset-0 bg-linear-to-b from-background via-transparent to-background"
      />
    </div>

    <div class="container flex flex-col items-center text-center">
      <h1
        class="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight animate-fade-up delay-100"
      >
        <span
          class="bg-linear-to-b from-foreground to-foreground/60 bg-clip-text text-transparent"
        >
          Beautiful maps, made simple.
        </span>
      </h1>

      <p
        class="mt-6 text-foreground/80 text-lg md:text-xl leading-relaxed animate-fade-up delay-200 max-w-lg"
      >
        Ready to use, customizable map components for Vue/Nuxt.
        <br class="hidden sm:block" />
        Built on MapLibre. Styled with Tailwind.
      </p>

      <div class="mt-8 animate-fade-up delay-300 w-full max-w-xl">
        <div
          class="bg-card border border-border rounded-lg shadow-xs overflow-hidden"
        >
          <!-- Package manager tabs -->
          <div
            class="flex items-center border-b border-border/50 px-1.5 overflow-x-auto"
          >
            <button
              v-for="pm in packageManagers"
              :key="pm.name"
              type="button"
              class="relative px-3 py-2 text-xs font-medium font-mono transition-colors shrink-0"
              :class="
                activePm === pm.name
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="activePm = pm.name"
            >
              {{ pm.name }}
              <span
                v-if="activePm === pm.name"
                class="absolute inset-x-1.5 bottom-0 h-px bg-primary"
              />
            </button>
          </div>

          <div class="flex items-center gap-3 px-4 py-3 font-mono text-sm">
            <span class="text-emerald-500 shrink-0">$</span>
            <code class="text-foreground/80 truncate flex-1 text-left">
              {{ installCommand }}
            </code>
            <button
              type="button"
              aria-label="Copy install command"
              class="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              @click="copy"
            >
              <Check v-if="copied" class="size-4 text-emerald-500" />
              <Copy v-else class="size-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        class="mt-8 flex flex-wrap justify-center items-center gap-3 animate-fade-up delay-400"
      >
        <Button size="lg" as-child>
          <NuxtLink to="/docs">
            Get Started
            <ArrowRight class="size-4" />
          </NuxtLink>
        </Button>
        <Button variant="ghost" size="lg" as-child>
          <NuxtLink to="/docs/basic-map">View Components</NuxtLink>
        </Button>
      </div>
    </div>
  </div>
</template>
