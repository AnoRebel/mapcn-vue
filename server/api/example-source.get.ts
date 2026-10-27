import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createError,
  defineEventHandler,
  getQuery,
  isNuxtError,
} from "nuxt/server";

export default defineEventHandler((event) => {
  const query = getQuery(event);
  const filename = query.filename as string;

  if (!filename) {
    throw createError({
      status: 400,
      statusText: "Filename is required",
    });
  }

  // Security: only allow bare .vue filenames (no path traversal)
  if (!filename.endsWith(".vue") || /[\\/]/.test(filename)) {
    throw createError({ status: 400, statusText: "Invalid file type" });
  }

  try {
    // Try multiple possible locations
    const possiblePaths = [
      join(process.cwd(), "app/components/docs/examples", filename),
      join(process.cwd(), "app/components/examples", filename),
    ];

    for (const filePath of possiblePaths) {
      try {
        const source = readFileSync(filePath, "utf-8");
        return source
          .replace(/~{1,2}\/registry\/map/g, "@/components/ui/map")
          .replace(/~\/components\/ui\//g, "@/components/ui/");
      } catch {
        continue;
      }
    }

    throw createError({ status: 404, statusText: "File not found" });
  } catch (error) {
    if (isNuxtError(error)) throw error;
    throw createError({
      status: 500,
      statusText: "Failed to read file",
    });
  }
});
