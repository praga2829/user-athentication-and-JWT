// Run this while the server is running: npm run check
const BASE = "http://localhost:3000";

async function request(path, options = {}) {
  const response = await fetch(BASE + path, options);
  return { status: response.status, body: await response.json() };
}

(async () => {
  const email = `check${Date.now()}@example.com`;
  const password = "TestPass123";
  const register = await request("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Security Check", email, password })
  });

  console.log("1. Register:", register.status === 201 ? "PASS" : "FAIL", register.status);

  const token = register.body.token;
  const protectedWithoutToken = await request("/api/goals");
  console.log("2. Protected route blocks missing token:",
    protectedWithoutToken.status === 401 ? "PASS" : "FAIL");

  const protectedWithToken = await request("/api/goals", {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log("3. Valid JWT opens protected route:",
    protectedWithToken.status === 200 ? "PASS" : "FAIL");

  const forged = await request("/api/goals", {
    headers: { Authorization: "Bearer forged.token.value" }
  });
  console.log("4. Forged token is rejected:",
    forged.status === 401 ? "PASS" : "FAIL");

  const wrongPassword = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "WrongPass123" })
  });
  console.log("5. Wrong password is rejected:",
    wrongPassword.status === 401 ? "PASS" : "FAIL");

  console.log("\nCheck complete. The login rate limit is 5 attempts per 15 minutes.");
})().catch(error => {
  console.error("Check failed. Is the server running?", error.message);
  process.exit(1);
});
