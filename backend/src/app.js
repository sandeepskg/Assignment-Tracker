import cors from "cors";
import express from "express";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Assignment from "./models/Assignment.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json());

let inMemoryAssignments = [];
const usingMongo = () => mongoose.connection.readyState === 1;

const validateAssignment = ({ title, subject, deadline }) => {
  if (!title?.trim()) return "Title is required";
  if (!subject?.trim()) return "Subject is required";
  if (!deadline || Number.isNaN(new Date(deadline).getTime())) return "A valid deadline is required";
  return null;
};

const normalize = (body) => ({
  title: body.title?.trim(),
  subject: body.subject?.trim(),
  description: body.description?.trim() || "",
  deadline: new Date(body.deadline),
  status: body.status === "Completed" ? "Completed" : "Pending"
});

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", database: usingMongo() ? "mongodb" : "memory" });
});

app.get("/api/assignments", async (_request, response) => {
  try {
    const assignments = usingMongo()
      ? await Assignment.find().sort({ deadline: 1 })
      : [...inMemoryAssignments].sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    response.json(assignments);
  } catch (error) {
    response.status(500).json({ message: "Could not fetch assignments" });
  }
});

app.post("/api/assignments", async (request, response) => {
  const error = validateAssignment(request.body);
  if (error) return response.status(400).json({ message: error });

  try {
    const data = normalize(request.body);
    if (usingMongo()) {
      const assignment = await Assignment.create(data);
      return response.status(201).json(assignment);
    }

    const assignment = {
      _id: crypto.randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryAssignments.push(assignment);
    return response.status(201).json(assignment);
  } catch (error) {
    return response.status(400).json({ message: error.message || "Could not create assignment" });
  }
});

app.put("/api/assignments/:id", async (request, response) => {
  const error = validateAssignment(request.body);
  if (error) return response.status(400).json({ message: error });

  try {
    const data = normalize(request.body);
    if (usingMongo()) {
      const assignment = await Assignment.findByIdAndUpdate(request.params.id, data, {
        new: true,
        runValidators: true
      });
      return assignment
        ? response.json(assignment)
        : response.status(404).json({ message: "Assignment not found" });
    }

    const index = inMemoryAssignments.findIndex((item) => item._id === request.params.id);
    if (index === -1) return response.status(404).json({ message: "Assignment not found" });

    inMemoryAssignments[index] = {
      ...inMemoryAssignments[index],
      ...data,
      updatedAt: new Date()
    };
    return response.json(inMemoryAssignments[index]);
  } catch (error) {
    return response.status(400).json({ message: error.message || "Could not update assignment" });
  }
});

app.patch("/api/assignments/:id/status", async (request, response) => {
  if (!["Pending", "Completed"].includes(request.body.status)) {
    return response.status(400).json({ message: "Status must be Pending or Completed" });
  }

  try {
    if (usingMongo()) {
      const assignment = await Assignment.findByIdAndUpdate(
        request.params.id,
        { status: request.body.status },
        { new: true, runValidators: true }
      );
      return assignment
        ? response.json(assignment)
        : response.status(404).json({ message: "Assignment not found" });
    }

    const index = inMemoryAssignments.findIndex((item) => item._id === request.params.id);
    if (index === -1) return response.status(404).json({ message: "Assignment not found" });
    inMemoryAssignments[index].status = request.body.status;
    inMemoryAssignments[index].updatedAt = new Date();
    return response.json(inMemoryAssignments[index]);
  } catch (error) {
    return response.status(400).json({ message: "Could not update status" });
  }
});

app.delete("/api/assignments/:id", async (request, response) => {
  try {
    if (usingMongo()) {
      const assignment = await Assignment.findByIdAndDelete(request.params.id);
      return assignment
        ? response.status(204).end()
        : response.status(404).json({ message: "Assignment not found" });
    }

    const index = inMemoryAssignments.findIndex((item) => item._id === request.params.id);
    if (index === -1) return response.status(404).json({ message: "Assignment not found" });
    inMemoryAssignments.splice(index, 1);
    return response.status(204).end();
  } catch (error) {
    return response.status(400).json({ message: "Could not delete assignment" });
  }
});

export default app;
