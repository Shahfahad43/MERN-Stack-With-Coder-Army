const { createClient } = require("redis");

const redisClient = createClient({
  username: "default",
  password: process.env.REDIS_PASS,
  socket: {
    host: "sedate-meaningful-ship-13423.db.redis.io",
    port: 12987,
  },
});

module.exports = redisClient;

// import { createClient } from "redis";

// const client = createClient({
//   username: "default",
//   password: process.env.REDIS_PASS,
//   socket: {
//     host: "sedate-meaningful-ship-13423.db.redis.io",
//     port: 12987,
//   },
// });

// client.on("error", (err) => console.log("Redis Client Error", err));

// await client.connect();

// await client.set("foo", "bar");
// const result = await client.get("foo");
// console.log(result); // >>> bar
