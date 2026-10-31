
const express = require("express");
const router = express.Router();
const Detection = require("../Detection");

// Save a new vehicle movement detection
router.post("/", async (req, res) => {
  try {
    const {
      vehicleType,
      confidence,
      cameraName,
      detectedAt,
      recordingPath,
    } = req.body;

    if (!["Car", "Bike"].includes(vehicleType)) {
      return res.status(400).json({
        message: "Vehicle type must be Car or Bike",
      });
    }

    if (
      typeof confidence !== "number" ||
      confidence < 0 ||
      confidence > 1
    ) {
      return res.status(400).json({
        message: "Confidence must be a number between 0 and 1",
      });
    }

    const detection = await Detection.create({
      vehicleType,
      confidence,
      cameraName: cameraName || "Parking Camera",
      detectedAt: detectedAt || new Date(),
      recordingPath: recordingPath || null,
      eventStatus: "Moving",
    });

    res.status(201).json({
      message: "Detection saved successfully",
      detection,
    });
  } catch (error) {
    console.error("Detection save error:", error);
    res.status(500).json({
      message: "Failed to save detection",
    });
  }
});

// Get detection history
router.get("/", async (req, res) => {
  try {
    const detections = await Detection.find()
      .sort({ detectedAt: -1 })
      .limit(500);

    res.status(200).json({
      total: detections.length,
      detections,
    });
  } catch (error) {
    console.error("Detection history error:", error);
    res.status(500).json({
      message: "Failed to fetch detection history",
    });
  }
});

// Get daily Car and Bike counts
router.get("/daily", async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    const start = new Date(`${date}T00:00:00.000Z`);
    const end = new Date(`${date}T23:59:59.999Z`);

    const counts = await Detection.aggregate([
      {
        $match: {
          detectedAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: "$vehicleType",
          total: { $sum: 1 },
        },
      },
    ]);

    const result = { date, cars: 0, bikes: 0 };

    counts.forEach((item) => {
      if (item._id === "Car") result.cars = item.total;
      if (item._id === "Bike") result.bikes = item.total;
    });

    res.status(200).json(result);
  } catch (error) {
    console.error("Daily detection error:", error);
    res.status(500).json({
      message: "Failed to fetch daily detection counts",
    });
  }
});

module.exports = router;
