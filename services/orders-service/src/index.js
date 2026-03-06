const express = require("express");

const app = express();
const port = process.env.PORT || 3003;

const usersServiceUrl = process.env.USERS_SERVICE_URL || "http://localhost:3001";
const productsServiceUrl = process.env.PRODUCTS_SERVICE_URL || "http://localhost:3002";

const orders = [];
let nextOrderId = 1;

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    service: "orders-service",
    status: "ok",
    dependencies: {
      users: usersServiceUrl,
      products: productsServiceUrl
    }
  });
});

app.get("/orders", (req, res) => {
  const status = req.query.status;
  const output = status ? orders.filter((item) => item.status === status) : orders;
  res.json(output);
});

app.get("/orders/:id", (req, res) => {
  const id = Number(req.params.id);
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return res.status(404).json({ error: "order_not_found" });
  }

  res.json(order);
});

app.get("/orders/user/:userId", (req, res) => {
  const userId = Number(req.params.userId);
  const userOrders = orders.filter((item) => item.userId === userId);
  res.json(userOrders);
});

app.get("/orders-summary", (req, res) => {
  const totalOrders = orders.length;
  const revenue = orders
    .filter((item) => item.status !== "cancelled")
    .reduce((sum, item) => sum + item.totalAmount, 0);

  const byStatus = orders.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});

  res.json({ totalOrders, revenue, byStatus });
});

app.post("/orders", async (req, res) => {
  const { userId, items } = req.body || {};

  if (!Number.isInteger(userId) || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: "invalid_order_payload",
      message: "Payload must include userId and non-empty items array"
    });
  }

  for (const line of items) {
    if (!Number.isInteger(line.productId) || !Number.isInteger(line.quantity) || line.quantity <= 0) {
      return res.status(400).json({
        error: "invalid_order_item",
        message: "Each item must include productId and quantity > 0"
      });
    }
  }

  try {
    const userResponse = await fetch(`${usersServiceUrl}/users/${userId}`);
    if (!userResponse.ok) {
      return res.status(400).json({ error: "user_not_found" });
    }

    const normalizedItems = [];
    let totalAmount = 0;

    for (const line of items) {
      const productResponse = await fetch(`${productsServiceUrl}/products/${line.productId}`);
      if (!productResponse.ok) {
        return res.status(400).json({
          error: "product_not_found",
          message: `Product ${line.productId} does not exist`
        });
      }

      const product = await productResponse.json();

      if (product.stock < line.quantity) {
        return res.status(400).json({
          error: "insufficient_stock",
          message: `Not enough stock for product ${product.id}`
        });
      }

      normalizedItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        quantity: line.quantity,
        lineTotal: product.price * line.quantity
      });

      totalAmount += product.price * line.quantity;
    }

    const reservedItems = [];

    for (const line of normalizedItems) {
      const reserveResponse = await fetch(`${productsServiceUrl}/products/${line.productId}/reserve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: line.quantity })
      });

      if (!reserveResponse.ok) {
        for (const reserved of reservedItems) {
          await fetch(`${productsServiceUrl}/products/${reserved.productId}/release`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity: reserved.quantity })
          });
        }

        return res.status(409).json({
          error: "stock_reservation_failed",
          message: `Could not reserve stock for product ${line.productId}`
        });
      }

      reservedItems.push({ productId: line.productId, quantity: line.quantity });
    }

    const order = {
      id: nextOrderId++,
      userId,
      items: normalizedItems,
      totalAmount,
      status: "created",
      createdAt: new Date().toISOString()
    };

    orders.push(order);

    res.status(201).json(order);
  } catch (error) {
    res.status(502).json({
      error: "bad_gateway",
      message: "Dependency service is unavailable",
      details: error.message
    });
  }
});

app.patch("/orders/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || "").toLowerCase();
  const allowedStatuses = ["created", "paid", "shipped", "cancelled"];
  const order = orders.find((item) => item.id === id);

  if (!order) {
    return res.status(404).json({ error: "order_not_found" });
  }

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      error: "invalid_status",
      message: `status must be one of: ${allowedStatuses.join(", ")}`
    });
  }

  if (order.status === "cancelled") {
    return res.status(409).json({
      error: "invalid_order_transition",
      message: "Cancelled orders cannot be changed"
    });
  }

  if (status === "cancelled" && order.status !== "cancelled") {
    for (const item of order.items) {
      const releaseResponse = await fetch(`${productsServiceUrl}/products/${item.productId}/release`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: item.quantity })
      });

      if (!releaseResponse.ok) {
        return res.status(409).json({
          error: "stock_release_failed",
          message: `Could not release stock for product ${item.productId}`
        });
      }
    }
  }

  order.status = status;
  order.updatedAt = new Date().toISOString();

  res.json(order);
});

app.listen(port, () => {
  console.log(`orders-service listening on ${port}`);
});
