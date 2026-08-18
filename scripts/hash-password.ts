/**
 * Run locally to generate an AUTH_USERS entry without the plaintext
 * password ever appearing in shell history, chat, or a committed file —
 * typed at a hidden prompt, hashed with scrypt, only the hash is printed.
 *
 * Usage: npx tsx scripts/hash-password.ts <username>
 */
import readline from "node:readline";
import { hashPassword } from "../lib/auth/session";

// Compared by char code rather than string literal, to keep control bytes
// (EOF/ETX/DEL) out of the source entirely.
const CODE_LF = 10;
const CODE_CR = 13;
const CODE_EOF = 4; // Ctrl+D
const CODE_ETX = 3; // Ctrl+C
const CODE_DEL = 127;
const CODE_BS = 8;
const NEWLINE = String.fromCharCode(CODE_LF);

function promptHidden(query: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(query);
    const stdin = process.stdin;

    if (!stdin.isTTY) {
      // Fallback for non-interactive shells — visible input, still never
      // written to shell history since it's read from stdin, not argv.
      const rl = readline.createInterface({ input: stdin, output: process.stdout });
      rl.question("", (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let input = "";
    const onData = (chunk: string) => {
      const code = chunk.charCodeAt(0);
      if (code === CODE_LF || code === CODE_CR || code === CODE_EOF) {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write(NEWLINE);
        resolve(input);
        return;
      }
      if (code === CODE_ETX) process.exit(1);
      if (code === CODE_DEL || code === CODE_BS) {
        input = input.slice(0, -1);
        return;
      }
      input += chunk;
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const username = process.argv[2];
  if (!username) {
    console.error("Usage: npx tsx scripts/hash-password.ts <username>");
    process.exit(1);
  }

  const password = await promptHidden(`Mot de passe pour "${username}" (invisible) : `);
  if (!password.trim()) {
    console.error("Mot de passe vide, abandon.");
    process.exit(1);
  }

  const passwordHash = hashPassword(password);
  console.log(NEWLINE + "Entrée à ajouter dans AUTH_USERS (variable d'env Vercel) :" + NEWLINE);
  console.log(JSON.stringify({ username, passwordHash, dbUrl: "", dbToken: "" }, null, 2));
}

main();
