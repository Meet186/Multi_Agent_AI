import express from "express";
import dotenv from "dotenv";
import proxy from "express-http-proxy";
import cors from "cors";
import cookieParser from "cookie-parser";
import protect from "./middleware/auth.middleware.js";
import { getCurrentuser } from "./controllers/user.controller.js";
import { proxyWithHeader } from "./utils/proxyWithHeader.js";
import morgan from "morgan";
dotenv.config();
const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));


const PORT = process.env.PORT;
app.use(morgan("dev"))
app.use(cookieParser());
app.use("/api/auth",proxy(process.env.AUTH_SERVICE_URL));
app.use("/api/chat",protect,proxyWithHeader(process.env.CHAT_SERVICE_URL));
app.get("/api/me",protect,getCurrentuser)
app.use("/api/agent", protect, proxyWithHeader(process.env.AGENT_SERVICE_URL))
app.use("/api/billing",protect,proxyWithHeader(process.env.BILLING_SERVICE));
app.get("/", (req, res) => {
  res.send("Gateway server is running");
});
app.listen(PORT, () => {
  console.log(`Gateway server is running on port ${PORT}`);
})
