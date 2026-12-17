// Pakai: npm run hash-password -- passwordKamu
import { createHash } from "node:crypto";

const pw = process.argv[2];
if (!pw) {
  console.log("Pakai: npm run hash-password -- passwordKamu");
  process.exit(1);
}
console.log("\nTempel baris ini ke file .env:\n");
console.log("VITE_ADMIN_PASSWORD_HASH=" + createHash("sha256").update(pw).digest("hex") + "\n");
