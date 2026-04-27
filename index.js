const express = require("express");
const mysql = require("mysql2");
const app = express();
app.use(express.json());

//MYSQL CONNECTION
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "myapp"
});
let dbReady = false;
const memoryUsers = [];
let nextMemoryUserId = 1;

db.connect((error) => {
  if (error) {
    console.log("DB error:", error);
    console.log("Running in in-memory fallback mode.");
  } else {
    dbReady = true;
    console.log("MySQL Connected");
  }
});

//HOME
app.get("/", (req, res) => {
  res.send("Welcome to the User API");
});

//GET USERS
app.get("/users", (req, res) => {
  if (dbReady) {
    db.query("SELECT * FROM users", (error, result) => {
      if (error) return res.status(500).json(error);
      res.json(result.map((row) => ({ id: Number(row.id), name: row.name })));
    });
  } else {
    res.json(memoryUsers.map((user) => ({ id: user.id, name: user.name })));
  }
});

//CREATE
app.post("/users", (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: "Name is required" });

  if (dbReady) {
    db.query("INSERT INTO users (name) VALUES (?)", [name], (error, result) => {
      if (error) return res.status(500).json(error);
      res.json({ id: result.insertId, name });
    });
  } else {
    const user = { id: nextMemoryUserId++, name };
    memoryUsers.push(user);
    res.json(user);
  }
});

//UPDATE
app.put("/users/:id", (req, res) => {
  const id = req.params.id;
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: "Name is required" });

  if (dbReady) {
    db.query(
      "UPDATE users SET name = ? WHERE id = ?",
      [name, id],
      (error, result) => {
        if (error) return res.status(500).json(error);

        if (result.affectedRows === 0) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({ id: Number(id), name });
      }
    );
  } else {
    const user = memoryUsers.find((user) => user.id === Number(id));
    if (!user) return res.status(404).json({ message: "User not found" });
    user.name = name;
    res.json({ id: Number(id), name });
  }
});

//DELETE 
app.delete("/users/:id", (req, res) => {
  const id = req.params.id;

  if (dbReady) {
    db.query("DELETE FROM users WHERE id = ?", [id], (error, result) => {
      if (error) return res.status(500).json(error);

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ message: "Deleted successfully" });
    });
  } else {
    const index = memoryUsers.findIndex((user) => user.id === Number(id));
    if (index === -1) return res.status(404).json({ message: "User not found" });
    memoryUsers.splice(index, 1);
    res.json({ message: "Deleted successfully" });
  }
});

//START SERVER
app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});