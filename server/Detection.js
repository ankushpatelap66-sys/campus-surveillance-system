
const mongoose = require("mongoose");

const detectionSchema = new mongoose.Schema(
  {
    // Parking Camera: Car/Bike
    // Main Gate: registered type or Unknown
    vehicleType: {
      type: String,
      enum: ["Car", "Bike", "Scooter", "Other", "Unknown"],
      required: true,
    },

    // Parking Camera AI confidence.
    // Main Gate OCR may not provide a numeric confidence.
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },

    // Keep camera names separate so the UI can filter them.
    cameraName: {
      type: String,
      required: true,
      default: "Parking Camera",
      trim: true,
    },

    // Main Gate OCR plate number
    vehicleNumber: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },

    // Main Gate authorization result
    authorized: {
      type: Boolean,
      default: null,
    },

    // Main Gate action
    action: {
      type: String,
      enum: ["ENTRY", "EXIT", "ALERT", "DETECTED", null],
      default: null,
    },

    ownerName: {
      type: String,
      default: null,
      trim: true,
    },

    detectedAt: {
      type: Date,
      default: Date.now,
    },

    recordingPath: {
      type: String,
      default: null,
    },

    // Existing Parking Camera movement status
    eventStatus: {
      type: String,
      enum: ["Moving", "Stopped"],
      default: "Moving",
    },
  },
  {
    timestamps: true,
  }
);

// Existing indexes
detectionSchema.index({ detectedAt: -1 });
detectionSchema.index({ vehicleType: 1, detectedAt: -1 });

// Main Gate plate history lookup
detectionSchema.index({ cameraName: 1, detectedAt: -1 });
detectionSchema.index({ vehicleNumber: 1, detectedAt: -1 });

module.exports =
  mongoose.models.Detection ||
  mongoose.model("Detection", detectionSchema);
