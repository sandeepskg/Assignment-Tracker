import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";

const port = Number(process.env.PORT || 5000);
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/student_assignment_tracker";

mongoose
  .connect(mongoUri)
  .then(() => console.log("Connected to MongoDB"))
  .catch((error) => {
    console.warn(`MongoDB unavailable (${error.message}). Using in-memory storage.`);
  });

app.listen(port, () => {
  console.log(`Assignment API running at http://localhost:${port}`);
});
