// Antigravity Stop hook: trước khi agent kết thúc, tự động typecheck các app/package có thay đổi .ts/.tsx.
// Đọc cấu hình từ .agents/project.json hoặc tự phát hiện thư mục TypeScript trong dự án.
const { spawnSync, spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const MAX_EXECUTIONS = 2;
const TIMEOUT_MS = 120000;
const STOP_REASONS = new Set(["NO_TOOL_CALL", "model_stop"]);
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".agents",
  ".agent",
  "dist",
  ".next",
  "build",
  "coverage",
  ".turbo",
]);

const readStdin = () =>
  new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
  });

const respond = (obj) => {
  process.stdout.write(JSON.stringify(obj));
  process.exit(0);
};

const allowStop = () => respond({ decision: "stop" });

const loadProjectConfig = () => {
  try {
    const cfgPath = path.resolve(__dirname, "..", "project.json");
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    }
  } catch {}
  return {};
};

const detectTypecheckCmd = (dir, root, configuredPm) => {
  const pm =
    configuredPm ||
    (fs.existsSync(path.join(dir, "pnpm-lock.yaml")) ||
    fs.existsSync(path.join(root, "pnpm-lock.yaml"))
      ? "pnpm"
      : fs.existsSync(path.join(dir, "yarn.lock")) ||
          fs.existsSync(path.join(root, "yarn.lock"))
        ? "yarn"
        : fs.existsSync(path.join(dir, "bun.lockb")) ||
            fs.existsSync(path.join(dir, "bun.lock")) ||
            fs.existsSync(path.join(root, "bun.lockb")) ||
            fs.existsSync(path.join(root, "bun.lock"))
          ? "bun"
          : "npm");

  if (pm === "pnpm") return "pnpm exec tsc --noEmit";
  if (pm === "yarn") return "yarn tsc --noEmit";
  if (pm === "bun") return "bunx tsc --noEmit";
  return "npx tsc --noEmit";
};

const isTsProject = (dir, root) =>
  fs.existsSync(path.join(dir, "package.json")) &&
  fs.existsSync(path.join(dir, "tsconfig.json")) &&
  (fs.existsSync(path.join(dir, "node_modules")) ||
    fs.existsSync(path.join(root, "node_modules")));

const isSameOrSubpath = (baseDir, targetDir) => {
  const rel = path.relative(baseDir, targetDir);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

const discoverTargets = (repoRoot, sessionRoot, cfg) => {
  const pm = cfg?.packageManager || "";
  const isScopedSession = sessionRoot !== repoRoot;

  if (Array.isArray(cfg?.apps) && cfg.apps.length > 0) {
    const targets = [];
    for (const app of cfg.apps) {
      if (app.verifyOnStop === false) continue;
      const appDir = path.resolve(repoRoot, app.path || ".");
      if (!fs.existsSync(appDir)) continue;
      if (
        isScopedSession &&
        !isSameOrSubpath(sessionRoot, appDir) &&
        !isSameOrSubpath(appDir, sessionRoot)
      ) {
        continue;
      }
      const cmd =
        typeof app.verifyOnStop === "string" && app.verifyOnStop.trim()
          ? app.verifyOnStop.trim()
          : app.verify?.typecheck ||
            (isTsProject(appDir, repoRoot)
              ? detectTypecheckCmd(appDir, repoRoot, pm)
              : "");
      if (!cmd) continue;
      if (
        !app.verifyOnStop &&
        !fs.existsSync(path.join(appDir, "node_modules")) &&
        !fs.existsSync(path.join(repoRoot, "node_modules"))
      ) {
        continue;
      }
      targets.push({ name: app.name || path.basename(appDir), dir: appDir, cmd });
    }
    return targets;
  }

  const dirs = [];
  const scanBase = isScopedSession ? sessionRoot : repoRoot;
  if (isTsProject(scanBase, repoRoot)) dirs.push(scanBase);

  const scanContainer = (containerDir) => {
    if (!fs.existsSync(containerDir)) return;
    for (const entry of fs.readdirSync(containerDir, { withFileTypes: true })) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      const fullPath = path.join(containerDir, entry.name);
      if (isTsProject(fullPath, repoRoot)) dirs.push(fullPath);
    }
  };

  scanContainer(scanBase);
  if (!isScopedSession) {
    scanContainer(path.join(repoRoot, "apps"));
    scanContainer(path.join(repoRoot, "packages"));
  }

  return [...new Set(dirs)].map((dir) => ({
    name:
      dir === repoRoot
        ? path.basename(repoRoot)
        : path.relative(repoRoot, dir) || path.basename(dir),
    dir,
    cmd: detectTypecheckCmd(dir, repoRoot, pm),
  }));
};

const hasChangedTsFiles = (dir) => {
  const git = spawnSync("git", ["status", "--porcelain", "."], {
    cwd: dir,
    encoding: "utf8",
  });
  if (git.status !== 0 || !git.stdout) return false;

  return git.stdout
    .split("\n")
    .filter(Boolean)
    .some((line) => {
      const filePath = line.slice(3).split(" -> ").pop().replace(/"/g, "").trim();
      return /\.(ts|tsx)$/.test(filePath);
    });
};

const runCheck = (cmd, cwd, timeoutMs) =>
  new Promise((resolve) => {
    const child = spawn(cmd, { cwd, shell: true, encoding: "utf8" });
    let out = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      resolve({ status: 1, output: `Timeout sau ${timeoutMs / 1000}s` });
    }, timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ status: code ?? 1, output: out });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ status: 1, output: err.message });
    });
  });

(async () => {
  // Bỏ qua verify-on-stop cho phiên subagent chỉ-đọc (plan/review) hoặc khi bật --no-verify
  if (
    process.env.AGY_SKIP_STOP_VERIFY === "1" ||
    process.env.AGY_SUBAGENT_MODE === "plan"
  ) {
    return allowStop();
  }

  let input;
  try {
    input = JSON.parse(await readStdin());
  } catch {
    return allowStop();
  }

  if (
    input.continuationActive === true ||
    !STOP_REASONS.has(input.terminationReason) ||
    input.fullyIdle === false ||
    input.permissionMode === "plan" ||
    input.mode === "plan"
  ) {
    return allowStop();
  }

  const sessionKey = String(
    input.conversationId || process.ppid || "default",
  ).replace(/[^a-zA-Z0-9_-]/g, "_");
  const counterFile = path.join(os.tmpdir(), `agy-stop-counter-${sessionKey}.json`);
  let execCount = 1;
  try {
    if (fs.existsSync(counterFile)) {
      const data = JSON.parse(fs.readFileSync(counterFile, "utf8"));
      if (Date.now() - (data.time || 0) < 5 * 60 * 1000) {
        execCount = (data.count || 0) + 1;
      }
    }
  } catch {}

  if (execCount >= MAX_EXECUTIONS || (input.executionNum ?? 1) >= MAX_EXECUTIONS) {
    try {
      fs.writeFileSync(
        counterFile,
        JSON.stringify({ count: execCount, time: Date.now() }),
        "utf8",
      );
    } catch {}
    return allowStop();
  }

  const repoRoot = path.resolve(__dirname, "..", "..");
  const sessionRoot = path.resolve(
    (input.workspacePaths || [])[0] || input.cwd || repoRoot,
  );
  if (!fs.existsSync(sessionRoot)) return allowStop();

  const cfg = loadProjectConfig();
  if (cfg?.rules?.verifyOnStop === false) {
    return allowStop();
  }
  const targetsToVerify = discoverTargets(repoRoot, sessionRoot, cfg).filter(
    (t) => hasChangedTsFiles(t.dir),
  );

  if (targetsToVerify.length === 0) {
    try {
      if (fs.existsSync(counterFile)) fs.unlinkSync(counterFile);
    } catch {}
    return allowStop();
  }

  const results = await Promise.all(
    targetsToVerify.map(async (target) => {
      const r = await runCheck(target.cmd, target.dir, TIMEOUT_MS);
      if (r.status !== 0) {
        const out = r.output.split("\n").filter(Boolean).slice(0, 30).join("\n");
        return `[${target.name}] (${target.cmd}) lỗi:\n${out}`;
      }
      return null;
    }),
  );
  const failures = results.filter(Boolean);

  if (failures.length === 0) {
    try {
      if (fs.existsSync(counterFile)) fs.unlinkSync(counterFile);
    } catch {}
    return allowStop();
  }

  try {
    fs.writeFileSync(
      counterFile,
      JSON.stringify({ count: execCount, time: Date.now() }),
      "utf8",
    );
  } catch {}

  respond({
    decision: "continue",
    reason: `Typecheck chưa pass, hãy sửa trước khi kết thúc (nếu là lỗi baseline có sẵn thì báo cáo riêng, không sửa lan man):\n${failures.join("\n\n")}`,
  });
})();
