import { defineEventHandler } from "nuxt/server";

export default defineEventHandler(async () => {
  try {
    const res = await fetch("https://api.github.com/repos/AnoRebel/mapcn-vue", {
      headers: { "User-Agent": "mapcn-vue" },
    });
    if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
    const data = (await res.json()) as { stargazers_count: number };
    const formattedCount =
      data.stargazers_count >= 1000
        ? `${(data.stargazers_count / 1000).toFixed(1)}k`
        : String(data.stargazers_count);
    return { count: data.stargazers_count, formatted: formattedCount };
  } catch (error) {
    console.error("Failed to fetch GitHub stars:", error);
    return { count: 0, formatted: "0" };
  }
});
