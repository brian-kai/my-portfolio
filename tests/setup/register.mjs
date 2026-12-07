// Loaded with `node --import` before every test file.
// 1. Lets tests import the app's TypeScript modules by their extensionless paths, the way the
//    app itself does (Node only strips types; it does not guess file extensions), and packages'
//    subpaths such as "next/server" that have no "exports" map.
// 2. Makes property runs reproducible on demand: FC_SEED=<seed> replays a reported failure and
//    FC_NUM_RUNS raises the number of generated cases.
import { registerHooks } from "node:module";
import fc from "fast-check";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error?.code !== "ERR_MODULE_NOT_FOUND" || /^[a-z]+:/.test(specifier)) throw error;
      const relative = /^\.{1,2}\//.test(specifier);
      for (const extension of relative ? [".ts", ".tsx"] : [".js"]) {
        try {
          return nextResolve(`${specifier}${extension}`, context);
        } catch {
          // Try the next extension.
        }
      }
      throw error;
    }
  },
});

fc.configureGlobal({
  numRuns: Number(process.env.FC_NUM_RUNS ?? 300),
  ...(process.env.FC_SEED ? { seed: Number(process.env.FC_SEED) } : {}),
});
