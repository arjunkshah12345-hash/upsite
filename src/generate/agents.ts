import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export interface AgentSpec {
  command: string;
  args: string[];
  /** Shown in docs/UI. */
  label: string;
}

export const INSTRUCTION =
  "Read BRIEF.md in this folder and follow it exactly. Write the finished website files into this folder, then stop.";

/**
 * Built-in adapters. Each runs the user's own CLI (their own subscription or API key) with the
 * working directory set to the site folder and the narrowest file-edit permissions the CLI offers.
 * Flags drift between CLI versions — override any of these in upsite.config.json → agent.custom.
 * {prompt} is replaced with the instruction; {briefFile} with the absolute path of BRIEF.md.
 */
export const AGENTS: Record<string, AgentSpec> = {
  claude: {
    label: "Claude Code",
    command: "claude",
    args: ["-p", "{prompt}", "--permission-mode", "acceptEdits", "--allowedTools", "Read,Write,Edit,Glob,Grep"],
  },
  codex: {
    label: "OpenAI Codex CLI",
    command: "codex",
    args: ["exec", "--skip-git-repo-check", "--sandbox", "workspace-write", "{prompt}"],
  },
  gemini: {
    label: "Gemini CLI",
    command: "gemini",
    args: ["-p", "{prompt}", "--approval-mode", "auto_edit"],
  },
  cursor: {
    label: "Cursor CLI",
    command: "cursor-agent",
    args: ["-p", "{prompt}", "--output-format", "text"],
  },
  opencode: {
    label: "opencode",
    command: "opencode",
    args: ["run", "{prompt}"],
  },
};

export function agentNames(custom?: Record<string, { command: string; args: string[] }>): string[] {
  return ["template", ...new Set([...Object.keys(AGENTS), ...Object.keys(custom ?? {})])];
}

export function resolveAgent(name: string, custom?: Record<string, { command: string; args: string[] }>): AgentSpec {
  if (custom?.[name]) return { label: name, ...custom[name] };
  const a = AGENTS[name];
  if (!a) throw new Error(`Unknown agent "${name}". Choose one of: ${agentNames(custom).join(", ")}`);
  return a;
}

export function findOnPath(cmd: string): string | undefined {
  if (cmd.includes("/")) return fs.existsSync(cmd) ? cmd : undefined;
  const exts = process.platform === "win32" ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";") : [""];
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    for (const ext of exts) {
      const p = path.join(dir, cmd + ext);
      try {
        if (fs.statSync(p).isFile()) return p;
      } catch {
        /* not here */
      }
    }
  }
  return undefined;
}

export function detectAgents(custom?: Record<string, { command: string; args: string[] }>) {
  return Object.entries({ ...AGENTS, ...Object.fromEntries(Object.entries(custom ?? {}).map(([k, v]) => [k, { label: k, ...v }])) }).map(
    ([name, a]) => ({ name, label: a.label, command: a.command, installed: !!findOnPath(a.command) }),
  );
}

export interface RunResult {
  code: number | null;
  timedOut: boolean;
  output: string;
}

/** Run a coding agent non-interactively in `cwd`. Output is streamed to `logFile`. */
export function runAgent(spec: AgentSpec, opts: { cwd: string; prompt: string; briefFile: string; timeoutMs: number; logFile: string; onLine?: (l: string) => void }): Promise<RunResult> {
  const bin = findOnPath(spec.command);
  if (!bin) {
    return Promise.reject(
      new Error(`"${spec.command}" isn't installed or isn't on your PATH. Install ${spec.label} and sign in, or pick another agent (or "template").`),
    );
  }
  const args = spec.args.map((a) => a.replaceAll("{prompt}", opts.prompt).replaceAll("{briefFile}", opts.briefFile));
  const log = fs.createWriteStream(opts.logFile, { flags: "a" });
  log.write(`$ ${spec.command} ${args.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(" ")}\n`);
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: opts.cwd, env: { ...process.env, CI: "1" }, stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    let output = "";
    let timedOut = false;
    const onData = (d: Buffer) => {
      const s = d.toString();
      output = (output + s).slice(-20_000);
      log.write(s);
      if (opts.onLine) s.split("\n").filter(Boolean).forEach(opts.onLine);
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 5000).unref();
    }, opts.timeoutMs);
    child.on("error", (e) => {
      clearTimeout(timer);
      log.end();
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      log.end(`\n[exit ${code}${timedOut ? ", timed out" : ""}]\n`);
      resolve({ code, timedOut, output });
    });
  });
}
