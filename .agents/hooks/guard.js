// Antigravity PreToolUse hook: chặn lệnh phá hủy, bảo vệ .env và kiểm soát rule động theo .agents/project.json.
// Đặt tại: <root>/.agents/hooks/guard.js
const fs = require("fs");
const path = require("path");

const DEFAULT_DECISION = "allow";

const loadProjectConfig = () => {
  try {
    const cfgPath = path.resolve(__dirname, "..", "project.json");
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    }
  } catch {}
  return {};
};

const readStdin = () =>
  new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
  });

const respond = (decision, reason) => {
  process.stdout.write(
    JSON.stringify(reason ? { decision, reason } : { decision }),
  );
  process.exit(0);
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildDenyCommands = (cfg) => {
  const protectedBranches = Array.isArray(cfg?.git?.protectedBranches) &&
    cfg.git.protectedBranches.length > 0
      ? cfg.git.protectedBranches
      : ["master", "main"];
  const branchGroup = protectedBranches.map(escapeRegex).join("|");
  const devBranch = cfg?.git?.devBranch || "dev";

  const rules = [
    [
      /\brm\b[^\n]*\s(-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)\b/,
      "Không chạy rm đệ quy. Hãy xóa từng file cụ thể hoặc hỏi người dùng.",
    ],
    [/\brmdir\s+.*\/s\b/i, "Không xóa thư mục đệ quy."],
    [/\bRemove-Item\b.*-Recurse/i, "Không xóa thư mục đệ quy."],
    [/\bdel\s+.*\/s\b/i, "Không xóa đệ quy."],
    [/\bgit\s+reset\s+--hard\b/, "Không chạy git reset --hard."],
    [/\bgit\s+clean\s+-[a-zA-Z]*f/, "Không chạy git clean -f."],
    [
      /\bgit\s+push\b.*(--force\b|--force-with-lease\b|\s-f\b)/,
      "Không force push.",
    ],
    [
      new RegExp(
        `\\bgit\\s+push\\s+(?:--\\S+\\s+)*(?:origin\\s+)?(?:HEAD:)?(${branchGroup})(?=\\s|$)`,
      ),
      `Không push trực tiếp lên nhánh bảo vệ (${protectedBranches.join("/")}). Hãy dùng nhánh ${devBranch} hoặc feature branch.`,
    ],
    [
      /dropDatabase|\.drop\(\)|\bdrop\s+(database|collection|table|schema)\b|deleteMany\(\s*\{\s*\}\s*\)|TRUNCATE\s+TABLE/i,
      "Không chạy lệnh phá hủy dữ liệu trên database.",
    ],
  ];

  if (cfg?.rules?.allowLocalDockerBuild === false) {
    rules.push([
      /\bdocker[- ]compose\b.*\bbuild\b/,
      "Cấu hình dự án không cho phép docker compose build cục bộ/VPS (chỉ build qua CI/CD).",
    ]);
  }

  return rules;
};

const ENV_CMD_RE =
  /(?:^|[\s"'\/\\=<>])\.env(?:\.(?!(?:example|sample|template|schema)\b)[\w.-]+)?(?=$|[\s"'|;&)])/i;

const sanitizeGitCommitMsg = (cmd) => {
  if (/^\s*git\s+commit\b/.test(cmd) && !/[;&|`$]/.test(cmd)) {
    return cmd.replace(/\s-m\s+("[^"]*"|'[^']*')/g, " -m <msg>");
  }
  return cmd;
};

const ASK_COMMANDS = [
  [
    /\b(pnpm|npm|yarn|bun)\s+add\b/,
    "Cài dependency mới cần được xác nhận hoặc nằm trong plan.",
  ],
  [
    /\b(pnpm|npm|bun)\s+(i|install)\s+[^-\s]/,
    "Cài dependency mới cần được xác nhận hoặc nằm trong plan.",
  ],
  [
    /\b(pip|pip3|uv|poetry)\s+(install|add)\s+[^-\s]/,
    "Cài package Python mới cần được xác nhận hoặc nằm trong plan.",
  ],
  [
    /\b(cargo\s+add|go\s+get)\s+/,
    "Cài package mới cần được xác nhận hoặc nằm trong plan.",
  ],
];

const ENV_PATH_RE =
  /(^|\/)\.env(?:\.(?!(?:example|sample|template|schema)$)[^/]+)?$/i;
const SENSITIVE_PATH =
  /(^|\/)(\.github\/workflows\/|docker-compose[^/]*\.ya?ml$|Dockerfile[^/]*$)/;
const WRITE_TOOLS = new Set([
  "write_file",
  "edit_file",
  "write_to_file",
  "replace_file_content",
  "multi_replace_file_content",
]);

const collectContent = (a = {}) =>
  [
    a.Content,
    a.Replacement,
    a.CodeContent,
    a.ReplacementContent,
    ...(a.Edits || []).map((e) => e.Replacement),
    ...(a.ReplacementChunks || []).map((c) => c.ReplacementContent),
  ]
    .filter((x) => typeof x === "string")
    .join("\n");

const buildCodeRules = (cfg) => {
  const guards = cfg?.rules?.codeGuards || {};
  const rules = [];

  if (guards.noAny !== false && cfg?.rules?.strictTypeScript !== false) {
    rules.push({
      test: (p) => /\.(ts|tsx)$/.test(p) && !/\.d\.ts$/.test(p),
      re: /(:\s*any\b|\bas\s+any\b|<any\b|\bany\[\])/,
      reason:
        "Cấm dùng kiểu any. Dùng unknown rồi narrow, hoặc khai báo type/interface rõ ràng.",
    });
  }

  if (guards.vnDateHelpers === true) {
    rules.push(
      {
        test: (p) => /\.(ts|tsx)$/.test(p) && !/\.(spec|test)\.(ts|tsx)$/.test(p),
        re: /setHours\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/,
        reason:
          "Không dùng setHours(0,0,0,0). Dùng date helper theo múi giờ Asia/Ho_Chi_Minh.",
      },
      {
        test: (p) => /\.(ts|tsx)$/.test(p) && !/\.(spec|test)\.(ts|tsx)$/.test(p),
        re: /new\s+Date\(\s*\)\s*\.toISOString\(\)\s*\.split\(\s*['"]T['"]\s*\)\s*\[\s*0\s*\]/,
        reason:
          "Không dùng new Date().toISOString().split('T')[0] (lệch GMT+7 lúc nửa đêm). Dùng helper ngày theo Asia/Ho_Chi_Minh.",
      },
    );
  }

  if (guards.layeredControllerNoOrm === true) {
    rules.push(
      {
        test: (p) => /\.(service|controller)\.ts$/.test(p) && !/\.spec\.ts$/.test(p),
        re: /@InjectModel\b/,
        reason:
          "Không inject Mongoose Model vào Service/Controller. Mọi truy vấn DB nằm ở tầng Repository.",
      },
      {
        test: (p) => /\.controller\.ts$/.test(p) && !/\.spec\.ts$/.test(p),
        re: /:\s*PrismaService\b/,
        reason:
          "Không inject PrismaService trực tiếp vào Controller. Mọi truy vấn DB đi qua Service / Repository.",
      },
    );
  }

  if (Array.isArray(guards.forbidParseFloatDirs) && guards.forbidParseFloatDirs.length > 0) {
    const dirPattern = guards.forbidParseFloatDirs.map(escapeRegex).join("|");
    rules.push({
      test: (p) =>
        new RegExp(`(${dirPattern})/.*\\.ts$`).test(p) && !/\.spec\.ts$/.test(p),
      re: /\bparseFloat\(/,
      reason:
        "Không dùng parseFloat() trong module tài chính/tiền tệ. Dùng kiểu Decimal chính xác.",
    });
  }

  return rules;
};

(async () => {
  let input;
  try {
    input = JSON.parse(await readStdin());
  } catch {
    return respond(DEFAULT_DECISION);
  }

  const cfg = loadProjectConfig();
  const name = input?.toolCall?.name;
  const args = input?.toolCall?.args || {};

  if (name === "run_command") {
    const cmd = String(args.CommandLine || "");
    for (const [re, reason] of buildDenyCommands(cfg)) {
      if (re.test(cmd)) return respond("deny", reason);
    }
    if (ENV_CMD_RE.test(sanitizeGitCommitMsg(cmd))) {
      return respond(
        "deny",
        "Không đọc/in/sửa file .env chứa secret. Chỉ nhắc tên biến và cập nhật .env.example.",
      );
    }
    for (const [re, reason] of ASK_COMMANDS) {
      if (re.test(cmd)) return respond("force_ask", reason);
    }
    return respond(DEFAULT_DECISION);
  }

  const target = String(
    args.Path || args.TargetFile || args.AbsolutePath || "",
  ).replace(/\\/g, "/");

  if (target && ENV_PATH_RE.test(target)) {
    return respond(
      "deny",
      "Không đọc/ghi file .env chứa secret. Chỉ nhắc tên biến và cập nhật .env.example.",
    );
  }

  if (WRITE_TOOLS.has(name)) {
    if (SENSITIVE_PATH.test(target)) {
      return respond(
        "force_ask",
        "File CI/CD hoặc Docker chỉ sửa khi plan hoặc người dùng cho phép.",
      );
    }
    const content = collectContent(args);
    for (const rule of buildCodeRules(cfg)) {
      if (rule.test(target) && rule.re.test(content)) {
        return respond("deny", rule.reason);
      }
    }
  }

  return respond(DEFAULT_DECISION);
})();
