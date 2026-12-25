import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import router from "./routes/auth.route.js";
dotenv.config();
const PORT = process.env.PORT;
const app = express();
app.use(express.json());
app.use("/",router);

app.get("/", (req, res) => {
  res.send("auth server is running");
});

app.get("/home")
app.listen(PORT, () => {
  console.log(`auth server is running on port ${PORT}`);
  connectDB();
})
