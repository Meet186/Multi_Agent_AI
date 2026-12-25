import express from "express";
import dotenv from "dotenv";
import proxy from "express-http-proxy";
import cors from "cors";
import cookieParser from "cookie-parser";
import protect from "./middleware/auth.middleware.js";
import { getCurrentuser } from "./controllers/user.controller.js";

dotenv.config();
const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));


const PORT = process.env.PORT;

app.use(cookieParser());


app.use("/api/auth",proxy(process.env.AUTH_SERVICE_URL));
app.get("/api/me",protect,getCurrentuser)
app.get("/", (req, res) => {
  res.send("Gateway server is running");
});
app.listen(PORT, () => {
  console.log(`Gateway server is running on port ${PORT}`);
})
