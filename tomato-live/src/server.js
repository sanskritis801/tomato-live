require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const connectDB = require("./config/db");
const redis = require("./config/redis");

async function start() {
  await connectDB();
  await redis.ping();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });
  io.on("connection", socket => {
    socket.on("order:subscribe", orderId => {
      if (typeof orderId === "string") socket.join(`order:${orderId}`);
    });
  });
  app.set("io", io);
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`Tomato Live listening on ${port}`));
}
start().catch(err => { console.error("Startup failed:", err); process.exit(1); });
