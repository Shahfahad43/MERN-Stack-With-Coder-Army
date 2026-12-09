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
