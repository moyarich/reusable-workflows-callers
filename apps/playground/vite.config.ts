import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import mdx from "@mdx-js/rollup";
import {
  createContentDiscovery,
  createMdxOptions,
  remarkRewriteSourceLinks,
} from "@moyarich/moyaforge-mdx";
import { mdxRegistryPlugin } from "@moyarich/moyaforge-mdx/vite";
import registry from "./registry.config.js";

const root = import.meta.dirname;
const discovery = createContentDiscovery(registry, root);
const { registry: discovered } = await discovery.get();

export default defineConfig({
  base: process.env.PAGES_BASE_PATH || "./",
  plugins: [
    mdxRegistryPlugin({ discovery, registry, root }),
    {
      ...mdx(
        createMdxOptions({
          additionalRemarkPlugins: [
            [
              remarkRewriteSourceLinks,
              { config: registry, root, routes: discovered.routes },
            ],
          ],
        }),
      ),
      enforce: "pre",
    },
    react({ include: /\.(?:js|jsx|md|mdx|ts|tsx)$/ }),
  ],
  server: { fs: { allow: ["../.."] } },
});
