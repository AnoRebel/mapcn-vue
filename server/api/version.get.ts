import { defineEventHandler, useRuntimeConfig } from "nuxt/server";

/**
 * Build/version endpoint so anyone can tell which build is live.
 *
 * Returns the semver from package.json plus the git description (nearest tag +
 * commits-since + short hash, or bare hash when untagged) and the build
 * timestamp. Values are computed at build time in nuxt.config.ts and surfaced
 * through runtimeConfig.public.buildInfo.
 */
export default defineEventHandler(() => {
  const { buildInfo } = useRuntimeConfig().public;
  return {
    version: buildInfo.version,
    commit: buildInfo.commit,
    describe: buildInfo.describe,
    builtAt: buildInfo.builtAt,
  };
});
