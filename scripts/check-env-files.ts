import { execFileSync } from "node:child_process";

const staged = process.argv.includes("--staged");

function listFiles(): string[] {
  if (staged) {
    const out = execFileSync(
      "git",
      ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
      {
        encoding: "utf8",
      },
    );
    return out.split("\0").filter(Boolean);
  }

  const out = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" });
  return out.split("\0").filter(Boolean);
}

function isEnvFile(file: string): boolean {
  const name = file.split("/").pop() ?? "";
  if (name === ".env.example") return false;
  return name === ".env" || name.startsWith(".env.");
}

const matches = listFiles().filter(isEnvFile);

if (matches.length > 0) {
  console.error(
    staged
      ? "Blocked: staged environment files must not be committed."
      : "Blocked: environment files must not be tracked.",
  );
  for (const file of matches) console.error(`  - ${file}`);
  console.error(
    "Only `.env.example` files may be committed. Remove them with `git rm --cached <file>`.",
  );
  process.exit(1);
}
