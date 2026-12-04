import type { RegistryConfiguration } from "@moyarich/moyaforge-mdx/vite";

export default {
  sources: {
    docs: {
      base: "../../docs",
      include: ["*.md"],
      pageFiles: "all",
      navigation: { label: "Documentation" },
    },
  },
} as const satisfies RegistryConfiguration;
