import dotenv from "dotenv";
import express from "express";
import apiRoutes from "./routes/apiRoutes.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(express.json({ limit: "256kb" }));
app.use("/api", apiRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DOMNER backend listening on http://localhost:${PORT}`);
});
