const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
const orderRoutes = require("./routes/orderRoutes");
const riderRoutes = require("./routes/riderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const evalRoutes = require("./routes/evalRoutes");
const { notFound, errorHandler } = require("./middleware/errors");

const app = express();
app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(rateLimit({ windowMs: 60_000, limit: 300 }));

// Keep exact raw bytes for HMAC webhook verification.
app.use(express.json({
  verify: (req, res, buf) => {
    if (req.originalUrl === "/api/payments/webhook") req.rawBody = Buffer.from(buf);
  }
}));

app.get("/", (req, res) => res.json({ name: "Tomato Live API", status: "running" }));
app.get("/api/health", (req, res) => res.json({ success: true }));
app.use("/api/orders", orderRoutes);
app.use("/api/riders", riderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/eval", evalRoutes);

const openapi = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: { title: "Tomato Live API", version: "1.0.0" },
    servers: [{ url: "http://localhost:5000" }]
  },
  apis: []
});
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(notFound);
app.use(errorHandler);
module.exports = app;
