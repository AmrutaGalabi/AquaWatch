
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env")
});

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB Tank Schema
const tankSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  capacity: {
    type: Number,
    required: true
  },
  level: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  }
});

const Tank = mongoose.model("Tank", tankSchema);

// Sample tanks: inserted only if the database is empty
async function addSampleTanks() {
  const count = await Tank.countDocuments();

  if (count === 0) {
    await Tank.insertMany([
      {
        id: 1,
        name: "Overhead Tank",
        location: "Building A",
        capacity: 5000,
        level: 78
      },
      {
        id: 2,
        name: "Underground Tank",
        location: "Main Campus",
        capacity: 10000,
        level: 45
      },
      {
        id: 3,
        name: "Hostel Tank",
        location: "Hostel Block",
        capacity: 3000,
        level: 15
      }
    ]);

    console.log("Sample tanks added to MongoDB");
  }
}

// Test backend
app.get("/api/status", (req, res) => {
  res.json({
    message: "AquaWatch backend is running successfully!"
  });
});

app.post("/api/ai/advice", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing"
      });
    }

    const tanks = req.body.tanks;

    if (!Array.isArray(tanks) || tanks.length === 0) {
      return res.status(400).json({
        message: "Please provide tank data"
      });
    }

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const tankSummary = tanks.map((tank) => ({
      name: tank.name,
      location: tank.location,
      capacity: tank.capacity,
      level: tank.level
    }));

    const prompt = `
You are AquaWatch, an AI water management advisor.

Analyze the following water tank information:
${JSON.stringify(tankSummary, null, 2)}

Give:
1. A short summary of the current water levels.
2. Identify tanks with low or high water levels.
3. Give practical water-saving suggestions.
4. Suggest actions to prevent overflow or water shortage.

Use simple English.
Do not invent sensor readings or water usage history.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    res.json({
      advice: response.text
    });

  } catch (error) {
    console.error("AI advice error:", error.message);

    res.status(500).json({
      message: "Unable to generate AI advice. Please try again."
    });
  }
});


// GET: View all tanks
app.get("/api/tanks", async (req, res) => {
  try {
    const tanks = await Tank.find().sort({ id: 1 });
    res.json(tanks);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch tanks"
    });
  }
});

// GET: View one tank
app.get("/api/tanks/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const tank = await Tank.findOne({ id });

    if (!tank) {
      return res.status(404).json({
        message: "Tank not found"
      });
    }

    res.json(tank);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch tank"
    });
  }
});

// POST: Add a new tank
app.post("/api/tanks", async (req, res) => {
  try {
    const { name, location, capacity, level } = req.body;

    if (
      !name ||
      !location ||
      capacity === undefined ||
      level === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all tank details"
      });
    }

    const lastTank = await Tank.findOne().sort({ id: -1 });
    const newId = lastTank ? lastTank.id + 1 : 1;

    const newTank = await Tank.create({
      id: newId,
      name,
      location,
      capacity: Number(capacity),
      level: Number(level)
    });

    res.status(201).json(newTank);
  } catch (error) {
    res.status(500).json({
      message: "Failed to add tank"
    });
  }
});

// PUT: Update a tank
app.put("/api/tanks/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, location, capacity, level } = req.body;

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (location !== undefined) updates.location = location;
    if (capacity !== undefined) updates.capacity = Number(capacity);
    if (level !== undefined) updates.level = Number(level);

    const tank = await Tank.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!tank) {
      return res.status(404).json({
        message: "Tank not found"
      });
    }

    res.json({
      message: "Tank updated successfully",
      tank
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update tank"
    });
  }
});

// DELETE: Delete a tank
app.delete("/api/tanks/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const tank = await Tank.findOneAndDelete({ id });

    if (!tank) {
      return res.status(404).json({
        message: "Tank not found"
      });
    }

    res.json({
      message: "Tank deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete tank"
    });
  }
});

// Connect MongoDB and then start the server
async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully!");

    await addSampleTanks();

    const PORT = 5000;

    app.listen(PORT, () => {
      console.log(
        `AquaWatch server running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
  }
}

startServer();
