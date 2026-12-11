import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const relay = spawn(process.execPath, ["relay.mjs"], { cwd: root, stdio: "inherit" });
const next = spawn(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "dev"], {
  cwd: root,
  stdio: "inherit",
});

next.on("exit", (code) => {
  relay.kill();
  process.exit(code ?? 0);
});

relay.on("exit", (code) => {
  if (code) console.error("El mando se detuvo.");
});
