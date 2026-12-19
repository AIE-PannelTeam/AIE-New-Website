// Creates (or resets) an admin login for /admin.
//
//   node scripts/create-admin.mjs someone@example.com
//
// Prints a new random password once. The person should change it after signing in
// (Admin → Change password). Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
// from .env.local and never prints the key. An existing user with that email gets the new
// password and the admin role.
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: node scripts/create-admin.mjs someone@example.com");
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Fill NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

// 18 characters from an alphabet without look-alikes (no 0/O, 1/l/I)
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const SYM = "!@#$%&*?";
let password = Array.from({ length: 16 }, () => ABC[randomInt(ABC.length)]).join("");
password = `${password.slice(0, 8)}${SYM[randomInt(SYM.length)]}${randomInt(10)}${password.slice(8)}`;

async function call(path, init) {
  const r = await fetch(`${url}${path}`, { ...init, headers: { ...h, ...(init.headers ?? {}) } });
  const text = await r.text();
  const body = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(`${path}: ${r.status} ${body?.msg ?? body?.message ?? text}`);
  return body;
}

// find an existing user with this email
let user = null;
for (let page = 1; page < 50 && !user; page++) {
  const { users = [] } = await call(`/auth/v1/admin/users?page=${page}&per_page=100`, { method: "GET" });
  user = users.find((u) => (u.email ?? "").toLowerCase() === email) ?? null;
  if (users.length < 100) break;
}

if (user) {
  await call(`/auth/v1/admin/users/${user.id}`, { method: "PUT", body: JSON.stringify({ password, email_confirm: true }) });
  console.log("Existing user: password reset.");
} else {
  user = await call(`/auth/v1/admin/users`, { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) });
  console.log("New user created.");
}

await call(`/rest/v1/user_roles?on_conflict=user_id,role`, {
  method: "POST",
  headers: { ...h, Prefer: "resolution=ignore-duplicates" },
  body: JSON.stringify({ user_id: user.id, role: "admin" }),
});

console.log(`Admin login for ${email}`);
console.log(`Password: ${password}`);
console.log("Sign in at /admin/login and change the password (Admin → Change password).");
