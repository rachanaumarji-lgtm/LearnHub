
const assert = require("node:assert/strict");

const BASE_URL =
  process.env.TEST_API_URL ||
  "http://localhost:4000/api";

async function request(path, options = {}) {
  const response = await fetch(
    `${BASE_URL}${path}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    },
  );

  const data = await response.json().catch(() => null);

  return {
    status: response.status,
    data,
  };
}

async function main() {
  let passed = 0;

  async function test(name, fn) {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  }

  await test("Public courses endpoint", async () => {
    const result = await request("/courses");

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(result.data));
  });

  await test("Course search", async () => {
    const result = await request(
      "/search/courses?q=python",
    );

    assert.equal(result.status, 200);
    assert.ok(Array.isArray(result.data.courses));
  });

  await test("Invalid registration rejected", async () => {
    const result = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "A",
        email: "invalid-email",
        password: "123",
      }),
    });

    assert.equal(result.status, 400);
  });

  await test("Protected profile", async () => {
    const result = await request("/auth/me");
    assert.equal(result.status, 401);
  });

  await test("Protected enrollments", async () => {
    const result = await request("/enrollments/me");
    assert.equal(result.status, 401);
  });

  await test("Protected learning goals", async () => {
    const result = await request("/goals");
    assert.equal(result.status, 401);
  });

  await test("Protected analytics", async () => {
    const result = await request("/analytics/overview");
    assert.equal(result.status, 401);
  });

  await test("Protected job trigger", async () => {
    const result = await request("/jobs/refresh", {
      method: "POST",
    });

    assert.equal(result.status, 401);
  });

  await test("Popular recommendations", async () => {
    const result = await request(
      "/recommendations/popular",
    );

    assert.equal(result.status, 200);
    assert.ok(
      Array.isArray(result.data.recommendations),
    );
  });

  await test("Invalid recommendation limit", async () => {
    const result = await request(
      "/recommendations/popular?limit=100",
    );

    assert.equal(result.status, 400);
  });

  console.log(`\n${passed} API tests passed.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
