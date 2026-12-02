
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const commandSchema = new mongoose.Schema({
  command: {
    type: String,
    enum: ["OPEN", "CLOSE", "BUZZER_ON", "BUZZER_OFF"],
    required: true,
  },
  status: {
    type: String,
    enum: ["Pending", "Processing", "Completed", "Failed"],
    default: "Pending",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: Date,
  error: String,
});

const ArduinoCommand =
  mongoose.models.ArduinoCommand ||
  mongoose.model("ArduinoCommand", commandSchema);

function verifyBridge(req, res, next) {
  const secret = req.headers["x-bridge-secret"];

  if (
    !process.env.ARDUINO_BRIDGE_SECRET ||
    secret !== process.env.ARDUINO_BRIDGE_SECRET
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized Arduino Bridge",
    });
  }

  next();
}

router.get("/commands/next", verifyBridge, async (req, res) => {
  try {
    const command = await ArduinoCommand.findOneAndUpdate(
      { status: "Pending" },
      { $set: { status: "Processing" } },
      { sort: { createdAt: 1 }, new: true }
    );

    res.json({ success: true, command: command || null });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

router.post("/commands/:id/ack", verifyBridge, async (req, res) => {
  try {
    const { success, error } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid command ID",
      });
    }

    const command = await ArduinoCommand.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: success ? "Completed" : "Failed",
          completedAt: new Date(),
          error: success ? null : error || "Arduino command failed",
        },
      },
      { new: true }
    );

    if (!command) {
      return res.status(404).json({
        success: false,
        message: "Command not found",
      });
    }

    res.json({ success: true, command });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

router.queueArduinoCommand = async function (command) {
  if (!["OPEN", "CLOSE", "BUZZER_ON", "BUZZER_OFF"].includes(command)) {
    throw new Error("Invalid Arduino command");
  }

  return ArduinoCommand.create({ command });
};

module.exports = router;
