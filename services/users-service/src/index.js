const express = require("express");

const app = express();
const port = process.env.PORT || 3001;
let nextUserId = 3;

const users = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com" },
  { id: 2, name: "Alan Turing", email: "alan@example.com" }
];

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ service: "users-service", status: "ok" });
});

app.get("/users", (req, res) => {
  res.json(users);
});

app.get("/users/:id", (req, res) => {
  const id = Number(req.params.id);
  const user = users.find((item) => item.id === id);

  if (!user) {
    return res.status(404).json({ error: "user_not_found" });
  }

  res.json(user);
});

app.post("/users", (req, res) => {
  const { name, email } = req.body || {};

  if (!name || !email || !String(email).includes("@")) {
    return res.status(400).json({
      error: "invalid_user_payload",
      message: "name and valid email are required"
    });
  }

  const emailExists = users.some((user) => user.email.toLowerCase() === String(email).toLowerCase());
  if (emailExists) {
    return res.status(409).json({
      error: "email_already_exists"
    });
  }

  const user = {
    id: nextUserId++,
    name: String(name),
    email: String(email)
  };

  users.push(user);
  res.status(201).json(user);
});

app.listen(port, () => {
  console.log(`users-service listening on ${port}`);
});
