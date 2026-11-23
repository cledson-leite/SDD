// Diagrama Mermaid da pilha de branches de um ticket até a base (só leitura).
// Uso: node .claude/scripts/diagrama-pilha.mjs <base> [head]   (head padrão: HEAD)
// Saída: os nós da pilha (ordem base → head) e as issues citadas (#n) nos commits de cada elo.
import { execFileSync } from "node:child_process";

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const ehAncestral = (a, b) => {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", a, b], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

const [base, head = "HEAD"] = process.argv.slice(2);
if (!base) {
  console.error("uso: node .claude/scripts/diagrama-pilha.mjs <base> [head]");
  process.exit(1);
}
const nomeHead = head === "HEAD" ? git("rev-parse", "--abbrev-ref", "HEAD") : head;
const tipHead = git("rev-parse", head);

const elos = git("for-each-ref", "--format=%(refname:short)", "refs/heads")
  .split("\n")
  .filter((b) => b && b !== base && !b.startsWith("backup/") && !b.startsWith("refs/backup/"))
  .filter((b) => ehAncestral(b, tipHead) && !ehAncestral(b, base))
  .map((b) => ({ nome: b, tip: git("rev-parse", b) }))
  .sort((a, b) => (b.nome === nomeHead) - (a.nome === nomeHead))
  .filter((b, i, todos) => todos.findIndex((o) => o.tip === b.tip) === i)
  .sort((a, b) => Number(git("rev-list", "--count", `${base}..${a.nome}`)) - Number(git("rev-list", "--count", `${base}..${b.nome}`)));

let anterior = base;
const linhas = ["flowchart LR", `  n0["${base}"]`];
const issuesDaPilha = new Set();
elos.forEach((elo, i) => {
  const mensagens = git("log", "--format=%s%n%b", `${anterior}..${elo.nome}`);
  const issues = [...new Set(mensagens.match(/#\d+/g) ?? [])];
  issues.forEach((n) => issuesDaPilha.add(n));
  const commits = git("rev-list", "--count", `${anterior}..${elo.nome}`);
  const rotulo = `${elo.nome}<br/>${issues.join(" ") || "sem issue citada"} · ${commits} commit(s)`;
  linhas.push(`  n${i + 1}["${rotulo}"]`, `  n${i} --> n${i + 1}`);
  anterior = elo.nome;
});
linhas.push(`  n${elos.length} ==> pr(["PR → ${base}"])`);

console.log("```mermaid\n" + linhas.join("\n") + "\n```");
console.log(`\nIssues da pilha: ${[...issuesDaPilha].join(" ") || "nenhuma citada nos commits"}`);
