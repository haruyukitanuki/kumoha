import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

/**
 * Copies a package's generated ES declaration file to a `.d.cts` sibling for CommonJS exports.
 * @param {string} packageDir
 * @returns {() => void}
 */
const mirrorCts = (packageDir) => () => {
  copyFileSync(resolve(packageDir, "dist/index.d.ts"), resolve(packageDir, "dist/index.d.cts"));
};

/**
 * Creates the shared Vite library build config for a Kumoha package.
 * @param {string} packageDir
 * @param {RegExp[]} external
 * @returns {import("vite").UserConfig}
 */
export const createLibraryConfig = (packageDir, external) => {
  return defineConfig({
    plugins: [
      dts({
        // api-extractor cannot follow extensionless specifiers under NodeNext.
        tsconfigPath: "./tsconfig.build.json",
        rollupTypes: true,
        afterBuild: mirrorCts(packageDir),
      }),
    ],
    build: {
      emptyOutDir: true,
      outDir: "dist",
      lib: {
        entry: resolve(packageDir, "src/index.ts"),
        fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
        formats: ["es", "cjs"],
      },
      rollupOptions: {
        external: [...external],
      },
    },
  });
};
