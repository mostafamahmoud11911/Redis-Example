import express from "express";
import dbConnection from "./db/dbConnection.js";
import Redis from "ioredis";
import User from "./db/models/User.js";

const app = express();
app.use(express.json());
const port = 3000;

const redis = new Redis();

redis.on("connect", () => {
  console.log("redis connect");
});

app.post("/users", async (req, res) => {
  const user = new User(req.body);
  await user.save();

  await redis.del("users"); // clear cache to update new data
  res.json({ message: "success" });
});

app.get("/users", async (req, res) => {
  const cache = await redis.get("users"); // get data from cache
  if (!cache) {
    const users = await User.find();
    await redis.setex("users", 10, JSON.stringify(users)); // cache for 10 seconds
    res.json({ message: "message from db", users });
  }

  res.json({ message: "message from cache", users: JSON.parse(cache) });
});

app.put("/users/:id", async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  await redis.del("users"); // clear cache to update new data
  res.json({ message: "success", user });
});

app.delete("/users/:id", async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  await redis.del("users"); // clear cache to update new data
  res.json({ message: "success", user });
});

app.listen(port, () => console.log(`Example app listening on port ${port}!`));
