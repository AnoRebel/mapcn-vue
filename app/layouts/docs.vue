<script setup lang="ts">
import { SidebarProvider } from "~/components/ui/sidebar";
import { TooltipProvider } from "~/components/ui/tooltip";
</script>

<template>
  <TooltipProvider>
    <SidebarProvider>
      <div class="flex min-h-screen w-full min-w-0 max-w-full flex-col overflow-x-clip">
        <AppHeader
          class="sticky top-0 z-50 bg-background/95 border-b backdrop-blur supports-backdrop-filter:bg-background/60"
        >
          <template #left>
            <MobileSidebarTrigger />
          </template>
        </AppHeader>
        <div class="flex flex-1 w-full min-w-0">
          <DocsSidebar />
          <main class="flex-1 min-w-0 max-w-full">
            <slot />
          </main>
        </div>
      </div>
    </SidebarProvider>
  </TooltipProvider>
</template>
