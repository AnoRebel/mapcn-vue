import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pkg from "./package.json" with { type: "json" };

/**
 * Build-time version info so users can tell which build is live.
 *
 * - `version`: semver from package.json (e.g. 0.1.0).
 * - `describe`: `git describe` — nearest tag + commits-since + short hash when
 *   tags exist, otherwise just the short hash. Falls back to CI-provided commit
 *   env vars (Railpack/Dokploy/generic) when git is unavailable in the build
 *   sandbox, then to "unknown".
 * - `commit`: short commit hash alone.
 * - `builtAt`: ISO timestamp the build ran.
 */
function git(cmd: string): string | null {
  try {
    return execSync(`git ${cmd}`, { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

const commitEnv =
  process.env.RAILPACK_GIT_SHA ||
  process.env.GIT_SHA ||
  process.env.SOURCE_COMMIT ||
  process.env.COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  "";

const commit = (git("rev-parse --short HEAD") || commitEnv.slice(0, 7) || "unknown");
const describe =
  git("describe --tags --always --dirty") || (commit !== "unknown" ? commit : "unknown");

const buildInfo = {
  version: pkg.version,
  commit,
  describe,
  builtAt: new Date().toISOString(),
};

export default defineNuxtConfig({
  compatibilityDate: "2026-01-06",
  future: { compatibilityVersion: 5 },
  // nuxt-umami's server endpoint still imports from #imports
  experimental: { nitroAutoImports: true },

  modules: [
    "@nuxtjs/color-mode",
    "@nuxt/fonts",
    "@nuxt/image",
    "@nuxt/eslint",
    "@nuxt/scripts",
    "nuxt-umami",
    "@nuxtjs/seo",
  ],

  // Only .vue files are components; shadcn-vue index.ts barrels would collide
  components: [{ path: "~/components", extensions: [".vue"] }],

  css: ["~/assets/css/main.css"],

  vite: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    plugins: [tailwindcss() as any],
  },

  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || "https://mapcn.anorebel.net",
    name: "mapcn-vue",
    description:
      "Beautiful, accessible map components for Vue/Nuxt. Built on MapLibre GL, styled with Tailwind CSS.",
    defaultLocale: "en",
  },

  ogImage: {
    enabled: false,
  },

  schemaOrg: {
    identity: {
      type: "Organization",
      name: "mapcn-vue",
      logo: "/icon.svg",
      url: "https://mapcn.anorebel.net",
    },
  },

  colorMode: {
    classSuffix: "",
    preference: "system",
    fallback: "light",
  },

  fonts: {
    families: [
      { name: "Geist", provider: "google" },
      { name: "Geist Mono", provider: "google" },
    ],
  },

  image: {
    domains: ["images.unsplash.com"],
  },

  app: {
    head: {
      htmlAttrs: { lang: "en" },
      meta: [
        {
          name: "version",
          content: `${buildInfo.version} (${buildInfo.describe})`,
        },
        { name: "build-commit", content: buildInfo.commit },
        { name: "build-time", content: buildInfo.builtAt },
      ],
      link: [{ rel: "icon", type: "image/svg+xml", href: "/icon.svg" }],
      script: process.env.NUXT_RYBBIT_SITE_ID
        ? [
            {
              src: 'https://rybbit.anorebel.net/api/script.js',
              defer: true,
              'data-site-id': process.env.NUXT_RYBBIT_SITE_ID,
            },
          ]
        : [],
    },
  },

  typescript: {
    strict: true,
  },

  alias: {
    "~/lib": fileURLToPath(new URL("./lib", import.meta.url)),
    "~/registry": fileURLToPath(new URL("./registry", import.meta.url)),
  },

  nitro: {
    preset: "bun",
  },

  umami: {
    id: process.env.NUXT_UMAMI_SITE_ID || "",
    host: "https://umami.anorebel.net",
    autoTrack: true,
    proxy: "cloak",
    // useDirective: true,
    // ignoreLocalhost: true,
    // excludeQueryParams: false,
    // domains: ['cool-site.app', 'my-space.site'],
    // customEndpoint: '/my-custom-endpoint',
    // enabled: false,
    // logErrors: true,
  },

  scripts: {
    registry: {
      // rybbitAnalytics: {
      //   scriptInput: {
      //     src: "https://rybbit.anorebel.net/api/script.js",
      //   },
      //   siteId: process.env.NUXT_RYBBIT_SITE_ID || "",
      // },
    },
  },

  runtimeConfig: {
    rybbit: {
      siteId: process.env.NUXT_RYBBIT_SITE_ID || "",
    },
    umami: {
      id: process.env.NUXT_UMAMI_SITE_ID || "",
    },
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || "https://mapcn.anorebel.net",
      buildInfo,
    },
  },
});
