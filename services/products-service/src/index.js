const express = require("express");

const app = express();
const port = process.env.PORT || 3002;
let nextProductId = 4;

const products = [
  {
    id: 1,
    name: "Mechanical Keyboard",
    description: "Hot-swap switch, RGB backlight",
    category: "accessories",
    price: 75,
    stock: 15
  },
  {
    id: 2,
    name: "Wireless Mouse",
    description: "Ergonomic design with silent click",
    category: "accessories",
    price: 35,
    stock: 30
  },
  {
    id: 3,
    name: "27 inch Monitor",
    description: "IPS panel, 144Hz refresh rate",
    category: "monitors",
    price: 260,
    stock: 8
  }
];

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ service: "products-service", status: "ok" });
});

app.get("/products", (req, res) => {
  const { category, q } = req.query;

  const filteredProducts = products.filter((item) => {
    const categoryMatch = category ? item.category === category : true;
    const queryMatch = q
      ? item.name.toLowerCase().includes(String(q).toLowerCase()) ||
        item.description.toLowerCase().includes(String(q).toLowerCase())
      : true;

    return categoryMatch && queryMatch;
  });

  res.json(filteredProducts);
});

app.post("/products", (req, res) => {
  const { name, description, category, price, stock } = req.body || {};

  if (!name || !category || !Number.isFinite(price) || !Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({
      error: "invalid_product_payload",
      message: "name, category, finite price and non-negative integer stock are required"
    });
  }

  const product = {
    id: nextProductId++,
    name: String(name),
    description: String(description || ""),
    category: String(category),
    price: Number(price),
    stock
  };

  products.push(product);
  res.status(201).json(product);
});

app.get("/products/:id", (req, res) => {
  const id = Number(req.params.id);
  const product = products.find((item) => item.id === id);

  if (!product) {
    return res.status(404).json({ error: "product_not_found" });
  }

  res.json(product);
});

app.post("/products/:id/reserve", (req, res) => {
  const id = Number(req.params.id);
  const quantity = Number(req.body?.quantity);
  const product = products.find((item) => item.id === id);

  if (!product) {
    return res.status(404).json({ error: "product_not_found" });
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return res.status(400).json({
      error: "invalid_quantity",
      message: "quantity must be a positive integer"
    });
  }

  if (product.stock < quantity) {
    return res.status(400).json({
      error: "insufficient_stock",
      message: `Available stock for product ${id} is ${product.stock}`
    });
  }

  product.stock -= quantity;

  res.json({
    productId: product.id,
    reserved: quantity,
    remainingStock: product.stock
  });
});

app.post("/products/:id/release", (req, res) => {
  const id = Number(req.params.id);
  const quantity = Number(req.body?.quantity);
  const product = products.find((item) => item.id === id);

  if (!product) {
    return res.status(404).json({ error: "product_not_found" });
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return res.status(400).json({
      error: "invalid_quantity",
      message: "quantity must be a positive integer"
    });
  }

  product.stock += quantity;

  res.json({
    productId: product.id,
    released: quantity,
    currentStock: product.stock
  });
});

app.patch("/products/:id/stock", (req, res) => {
  const id = Number(req.params.id);
  const delta = Number(req.body?.delta);
  const product = products.find((item) => item.id === id);

  if (!product) {
    return res.status(404).json({ error: "product_not_found" });
  }

  if (!Number.isInteger(delta)) {
    return res.status(400).json({
      error: "invalid_stock_delta",
      message: "delta must be an integer"
    });
  }

  if (product.stock + delta < 0) {
    return res.status(400).json({
      error: "insufficient_stock",
      message: "Stock cannot be negative"
    });
  }

  product.stock += delta;

  res.json({
    productId: product.id,
    delta,
    currentStock: product.stock
  });
});

app.listen(port, () => {
  console.log(`products-service listening on ${port}`);
});
