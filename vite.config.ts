// Build config for the TanStack Start app.
//
// Preferred path: @lovable.dev/vite-tanstack-config, which bundles the devtools,
// tanstackStart, viteReact, tailwindcss, tsConfigPaths and nitro plugins plus sandbox
// handling. That package can be missing in some deploy environments, so when its import
// fails we fall back to assembling the same essential plugins ourselves. Do not add the
// underlying plugins to the preferred path — duplicates would break the build.
import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig, type ConfigEnv, type UserConfig } from "vite";

type WrapperModule = typeof import("@lovable.dev/vite-tanstack-config");

async function loadWrapper(): Promise<WrapperModule | null> {
  try {
    return await import("@lovable.dev/vite-tanstack-config");
  } catch {
    return null;
  }
}

async function fallbackConfig(env: ConfigEnv): Promise<UserConfig> {
  const [{ default: tailwindcss }, { default: tsConfigPaths }, { tanstackStart }, { default: viteReact }] =
    await Promise.all([
      import("@tailwindcss/vite"),
      import("vite-tsconfig-paths"),
      import("@tanstack/react-start/plugin/vite"),
      import("@vitejs/plugin-react"),
    ]);

  const plugins: UserConfig["plugins"] = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
  ];

  if (env.command === "build") {
    try {
      const { nitro } = await import("nitro/vite");
      plugins.push(nitro({ preset: "cloudflare-module" }));
    } catch {
      // nitro is an optional deploy target; a plain client build still works without it.
    }
  }

  return mergeConfig(
    {
      resolve: {
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
        dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
      },
      plugins,
    },
    { server: { host: "::", port: 8080 } },
  );
}

export default defineConfig(async (env) => {
  const wrapper = await loadWrapper();
  if (wrapper) {
    return wrapper.defineConfig({
      tanstackStart: {
        // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
        // nitro/vite builds from this
        server: { entry: "server" },
      },
    })(env);
  }
  return fallbackConfig(env);
});
