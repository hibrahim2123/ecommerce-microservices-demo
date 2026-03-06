const express = require("express");
const crypto = require("crypto");
const path = require("path");
const { createClient } = require("redis");

const app = express();
const port = process.env.PORT || 3000;
const upstreamTimeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS || 4000);
const redisUrl = process.env.REDIS_URL || "";

const usersServiceUrl = process.env.USERS_SERVICE_URL || "http://localhost:3001";
const productsServiceUrl = process.env.PRODUCTS_SERVICE_URL || "http://localhost:3002";
const ordersServiceUrl = process.env.ORDERS_SERVICE_URL || "http://localhost:3003";

let redisClient = null;
let redisStatus = "disabled";

if (redisUrl) {
  redisClient = createClient({ url: redisUrl });

  redisClient.on("error", (error) => {
    redisStatus = "error";
    console.error("redis error:", error.message);
  });

  redisClient
    .connect()
    .then(() => {
      redisStatus = "connected";
      console.log("redis connected");
    })
    .catch((error) => {
      redisStatus = "error";
      console.error("redis connect failed:", error.message);
    });
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader("x-request-id", req.requestId);
  next();
});

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} requestId=${req.requestId}`);
  next();
});

app.get("/health", async (req, res) => {
  if (redisClient && redisClient.isOpen) {
    try {
      await redisClient.ping();
      redisStatus = "connected";
    } catch (_error) {
      redisStatus = "error";
    }
  }

  res.json({
    service: "api-gateway",
    status: "ok",
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
    upstreamTimeoutMs,
    services: {
      users: usersServiceUrl,
      products: productsServiceUrl,
      orders: ordersServiceUrl,
      redis: redisUrl || null
    },
    redis: {
      enabled: Boolean(redisUrl),
      status: redisStatus
    }
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

async function proxyRequest(targetUrl, req, res, method = "GET") {
  try {
    const options = { method };

    if (method !== "GET" && method !== "HEAD") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(req.body || {});
    }

    const response = await fetch(targetUrl, {
      ...options,
      signal: AbortSignal.timeout(upstreamTimeoutMs)
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : { raw: await response.text() };

    res.status(response.status).json(payload);
  } catch (error) {
    const isTimeout = error.name === "TimeoutError";

    res.status(502).json({
      error: "bad_gateway",
      message: isTimeout ? "Upstream service timeout" : "Upstream service is unavailable",
      requestId: req.requestId,
      details: error.message
    });
  }
}

app.get("/api/users", async (req, res) => {
  await proxyRequest(`${usersServiceUrl}/users`, req, res);
});

app.get("/api/users/:id", async (req, res) => {
  await proxyRequest(`${usersServiceUrl}/users/${req.params.id}`, req, res);
});

app.post("/api/users", async (req, res) => {
  await proxyRequest(`${usersServiceUrl}/users`, req, res, "POST");
});

app.get("/api/products", async (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  const targetUrl = query
    ? `${productsServiceUrl}/products?${query}`
    : `${productsServiceUrl}/products`;

  await proxyRequest(targetUrl, req, res);
});

app.get("/api/products/:id", async (req, res) => {
  await proxyRequest(`${productsServiceUrl}/products/${req.params.id}`, req, res);
});

app.get("/api/orders", async (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  const targetUrl = query
    ? `${ordersServiceUrl}/orders?${query}`
    : `${ordersServiceUrl}/orders`;

  await proxyRequest(targetUrl, req, res);
});

app.get("/api/orders/:id", async (req, res) => {
  await proxyRequest(`${ordersServiceUrl}/orders/${req.params.id}`, req, res);
});

app.get("/api/users/:id/orders", async (req, res) => {
  await proxyRequest(`${ordersServiceUrl}/orders/user/${req.params.id}`, req, res);
});

app.post("/api/orders", async (req, res) => {
  await proxyRequest(`${ordersServiceUrl}/orders`, req, res, "POST");
});

app.get("/api/orders-summary", async (req, res) => {
  await proxyRequest(`${ordersServiceUrl}/orders-summary`, req, res);
});

app.post("/api/products", async (req, res) => {
  await proxyRequest(`${productsServiceUrl}/products`, req, res, "POST");
});

app.patch("/api/products/:id/stock", async (req, res) => {
  await proxyRequest(`${productsServiceUrl}/products/${req.params.id}/stock`, req, res, "PATCH");
});

app.patch("/api/orders/:id/status", async (req, res) => {
  await proxyRequest(`${ordersServiceUrl}/orders/${req.params.id}/status`, req, res, "PATCH");
});

app.listen(port, () => {
  console.log(`api-gateway listening on ${port}`);
});
