#!/usr/bin/env node
// Cross-platform subagent runner qua Antigravity CLI (`agy`) cho Windows & Linux/VPS.
// Cho phép chọn model & mức suy luận (hydrogen + --effort low..max, hydrogen-low..xhigh, sonnet, opus), scoped context (--app/--no-skills/--no-verify) và structured output (--json-schema).
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EFFORT_LEVELS = new Set(["low", "medium", "high", "xhigh"]);

const ROLE_TO_CONFIG = {
  hydrogen: { model: "gemini-4-hydrogen", effort: "" },
  "hydrogen-low": { model: "gemini-4-hydrogen", effort: "low" },
  "hydrogen-medium": { model: "gemini-4-hydrogen", effort: "medium" },
  "hydrogen-high": { model: "gemini-4-hydrogen", effort: "high" },
  "hydrogen-xhigh": { model: "gemini-4-hydrogen", effort: "xhigh" },
};

const LABELS = {
  "gemini-4-hydrogen": "Gemini 4 Hydrogen",
  "gemini-4-hydrogen-low": "Gemini 4 Hydrogen - Low",
  "gemini-4-hydrogen-medium": "Gemini 4 Hydrogen - Medium",
  "gemini-4-hydrogen-high": "Gemini 4 Hydrogen - High",
  "gemini-4-hydrogen-xhigh": "Gemini 4 Hydrogen - XHigh",
};

const EFFORT_LABELS = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "XHigh",
};

const loadProjectApps = (repoRoot) => {
  try {
    const cfgPath = path.join(repoRoot, ".agents", "project.json");
    if (!fs.existsSync(cfgPath)) return [];
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    return Array.isArray(cfg?.apps) ? cfg.apps : [];
  } catch {
    return [];
  }
};

const resolveAppDir = (repoRoot, appQuery) => {
  const apps = loadProjectApps(repoRoot);
  const q = appQuery.trim();
  const qLower = q.toLowerCase();

  const match =
    apps.find((a) => a?.name === q || path.basename(a?.path || "") === q) ||
    apps.find(
      (a) =>
        (a?.name || "").toLowerCase() === qLower ||
        path.basename(a?.path || "").toLowerCase() === qLower,
    );

  if (match && match.path) {
    return { ok: true, dir: path.resolve(repoRoot, match.path) };
  }

  const available = apps
    .map((a) => a?.name || path.basename(a?.path || ""))
    .filter(Boolean);
  return { ok: false, available };
};

const usage = () => {
  console.log(`Usage: node .agents/scripts/subagent-run.mjs (--role <role> | --model <slug>) [--effort <low|medium|high|xhigh|max>] [--mode <plan|default|accept-edits|auto>] [--app <name>] [--no-skills] [--no-verify] [--json-schema <json|path>] (--prompt "..." | --prompt-file <path>) [--cwd <dir>] [--timeout <sec>] [--raw-json]

Gemini Roles (chủ lực — Gemini 4 Hydrogen):
  hydrogen        -> gemini-4-hydrogen (+ --effort <level>)
  hydrogen-low    -> gemini-4-hydrogen --effort low    (quét file, grep, docs-sync, CRUD/DTO theo spec rõ)
  hydrogen-medium -> gemini-4-hydrogen --effort medium (triển khai module BE/FE theo plan, sửa code vừa)
  hydrogen-high   -> gemini-4-hydrogen --effort high   (phân tích yêu cầu phức tạp, /plan, /review sâu)
  hydrogen-xhigh  -> gemini-4-hydrogen --effort xhigh  (kiến trúc cực khó, concurrency/security audit)

Claude Roles (hạn mức ít - dùng tiết kiệm):
  sonnet          -> claude-sonnet-4-6                 (backup worker code / fix)
  opus            -> claude-opus-4-6-thinking          (second-opinion review / kiến trúc trọng yếu)

Modes:
  plan            -> chỉ-đọc, phân tích / lập kế hoạch / review (mặc định; tự bỏ qua Stop hook verify-on-stop)
  default         -> cho phép sửa file & chạy lệnh trong phạm vi prompt

Options:
  --effort <level>      -> chọn mức suy luận: low | medium | high | xhigh | max (áp dụng cho Gemini)
  --app <name>          -> khóa --cwd vào thư mục app khai báo trong .agents/project.json (apps[])
  --no-skills           -> truyền --disable-slash-commands để tắt mở rộng skill/slash command
  --no-verify           -> bỏ qua Stop hook verify-on-stop (tự động bật khi --mode plan)
  --json-schema <spec>  -> truyền --json-schema (chuỗi JSON hoặc đường dẫn file) ép cấu trúc output`);
};

const readStdin = () =>
  new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
  });

const parseArgs = (argv) => {
  const opts = {
    role: "",
    modelOverride: "",
    effort: "",
    mode: "plan",
    prompt: "",
    promptFile: "",
    workdir: "",
    app: "",
    noSkills: false,
    noVerify: false,
    jsonSchema: "",
    timeoutSec: 300,
    rawJson: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) {
        console.error(`Missing value for ${arg}`);
        process.exit(2);
      }
      return argv[++i];
    };

    if (arg === "--role") opts.role = next();
    else if (arg === "--model") opts.modelOverride = next();
    else if (arg === "--effort") opts.effort = next().toLowerCase();
    else if (arg === "--mode") opts.mode = next();
    else if (arg === "--prompt") opts.prompt = next();
    else if (arg === "--prompt-file") opts.promptFile = next();
    else if (arg === "--cwd") opts.workdir = next();
    else if (arg === "--app") opts.app = next();
    else if (arg === "--no-skills") opts.noSkills = true;
    else if (arg === "--no-verify") opts.noVerify = true;
    else if (arg === "--json-schema") opts.jsonSchema = next();
    else if (arg === "--timeout") opts.timeoutSec = Number(next()) || 300;
    else if (arg === "--raw-json") opts.rawJson = true;
    else if (arg === "-h" || arg === "--help") opts.help = true;
    else {
      console.error(`Unknown arg: ${arg}`);
      usage();
      process.exit(2);
    }
  }
  return opts;
};

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    usage();
    process.exit(0);
  }

  if (opts.effort && !EFFORT_LEVELS.has(opts.effort)) {
    console.error(`Error: invalid --effort '${opts.effort}'. Valid: ${[...EFFORT_LEVELS].join(", ")}`);
    process.exit(2);
  }

  const roleCfg = ROLE_TO_CONFIG[opts.role];
  const rawModel = opts.modelOverride || roleCfg?.model;
  if (!rawModel) {
    console.error("Error: specify valid --role or --model.");
    usage();
    process.exit(2);
  }

  const effort = opts.effort || roleCfg?.effort || "";
  const isClaude = rawModel.startsWith("claude-");
  const model = !isClaude && opts.effort
    ? rawModel.replace(/-(low|medium|high|xhigh|max)$/, "")
    : rawModel;

  let prompt = opts.prompt;
  if (opts.promptFile) {
    if (!fs.existsSync(opts.promptFile)) {
      console.error(`Error: prompt file not found: ${opts.promptFile}`);
      process.exit(2);
    }
    prompt = fs.readFileSync(opts.promptFile, "utf8");
  }
  if (!prompt && !process.stdin.isTTY) {
    prompt = await readStdin();
  }
  if (!prompt || !prompt.trim()) {
    console.error("Error: provide --prompt, --prompt-file, or stdin.");
    process.exit(2);
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(__dirname, "..", "..");

  let workdir = repoRoot;
  if (opts.workdir) {
    workdir = path.resolve(opts.workdir);
  } else if (opts.app) {
    const resolved = resolveAppDir(repoRoot, opts.app);
    if (!resolved.ok) {
      const hint = resolved.available.length
        ? `Available apps in .agents/project.json: ${resolved.available.join(", ")}`
        : "No apps configured in .agents/project.json (run /init-project or pass --cwd <dir>).";
      console.error(`Error: unknown --app '${opts.app}'. ${hint}`);
      process.exit(2);
    }
    workdir = resolved.dir;
  }

  if (!fs.existsSync(workdir)) {
    console.error(`Error: workdir does not exist: ${workdir}`);
    process.exit(2);
  }

  const agyArgs = ["--model", model, "--output-format", "json"];
  if (effort && !isClaude) {
    agyArgs.push("--effort", effort);
  }
  if (opts.noSkills) {
    agyArgs.push("--disable-slash-commands");
  }
  if (opts.jsonSchema) {
    agyArgs.push("--json-schema", opts.jsonSchema);
  }
  if (opts.mode === "plan") {
    agyArgs.push("--mode", "plan");
  } else if (opts.mode === "accept-edits" || opts.mode === "auto") {
    agyArgs.push("--mode", opts.mode);
  } else if (opts.mode !== "default") {
    console.error("Error: --mode must be 'plan', 'default', 'accept-edits', or 'auto'.");
    process.exit(2);
  }
  agyArgs.push("-p", prompt);

  const subagentEnv = {
    ...process.env,
    AGY_SUBAGENT_MODE: opts.mode,
    ...(opts.noVerify || opts.mode === "plan" ? { AGY_SKIP_STOP_VERIFY: "1" } : {}),
  };

  // Claude models trong agy không hỗ trợ --effort; Gemini truyền --effort khi được cấu hình
  const result = await new Promise((resolve) => {
    const child = spawn("agy", agyArgs, {
      cwd: workdir,
      env: subagentEnv,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, opts.timeoutSec * 1000);

    child.stdout.on("data", (d) => (stdout += d.toString("utf8")));
    child.stderr.on("data", (d) => (stderr += d.toString("utf8")));

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: err.code === "ENOENT" ? 127 : 1, stdout, stderr, err, timedOut });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: timedOut ? 124 : (code ?? 1), stdout, stderr, err: null, timedOut });
    });
  });

  if (result.err?.code === "ENOENT") {
    console.error(
      "[subagent-run] CLI 'agy' không có trong PATH. Hãy dùng native invoke_subagent(Model='flash_lite'|'inherit'|'flash'|'pro') để thay thế.",
    );
    process.exit(127);
  }

  if (result.code !== 0) {
    console.error(
      `[subagent-run] FAILED (exit=${result.code}, model=${model}${effort && !isClaude ? `, effort=${effort}` : ""}, mode=${opts.mode}${result.timedOut ? ", timeout" : ""})`,
    );
    if (result.stderr.trim()) console.error(result.stderr.trim().slice(0, 1500));
    if (result.stdout.trim()) console.error(result.stdout.trim().slice(0, 1500));
    process.exit(result.code);
  }

  if (opts.rawJson) {
    process.stdout.write(result.stdout);
    process.exit(0);
  }

  const lines = result.stdout.trim().split(/\r?\n/).filter(Boolean);
  let parsed = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const obj = JSON.parse(lines[i]);
      if (obj && typeof obj === "object" && "response" in obj) {
        parsed = obj;
        break;
      }
    } catch {}
  }

  if (!parsed) {
    console.log(result.stdout.trim().slice(0, 4000));
    process.exit(0);
  }

  const u = parsed.usage || {};
  const baseLabel = LABELS[model] || model;
  const label = effort && !isClaude && !baseLabel.includes(" - ")
    ? `${baseLabel} - ${EFFORT_LABELS[effort] || effort}`
    : baseLabel;
  console.log(
    `[subagent-run] (${label}) model=${model}${effort && !isClaude ? ` effort=${effort}` : ""} mode=${opts.mode} status=${parsed.status} turns=${parsed.num_turns ?? "?"} duration=${(parsed.duration_seconds ?? 0).toFixed(1)}s tokens(in=${u.input_tokens ?? 0},out=${u.output_tokens ?? 0},think=${u.thinking_tokens ?? 0},cache=${u.cache_read_tokens ?? 0}) id=${parsed.conversation_id ?? ""}`,
  );
  console.log("--- RESPONSE ---");
  process.stdout.write(String(parsed.response || "").trimEnd() + "\n");
};

main();
