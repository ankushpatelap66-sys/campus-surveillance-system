
const mongoose = require("mongoose");

const detectionSchema = new mongoose.Schema(
  {
    // Detected vehicle type
    vehicleType: {
      type: String,
      enum: ["Car", "Bike", "Scooter", "Other", "Unknown"],
      required: true,
    },

    // AI detection confidence
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },

    // Camera name
    cameraName: {
      type: String,
      required: true,
      default: "Main Gate Camera",
      trim: true,
    },

    // Recognized number plate
    vehicleNumber: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },

    // Vehicle authorization status
    authorized: {
      type: Boolean,
      default: null,
    },

    // Gate action
    action: {
      type: String,
      enum: ["ENTRY", "EXIT", "ALERT", "DETECTED", null],
      default: null,
    },

    // Vehicle owner
    ownerName: {
      type: String,
      default: null,
      trim: true,
    },

    // Detection date and time
    detectedAt: {
      type: Date,
      default: Date.now,
    },

    // Vehicle movement status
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

// Database indexes
detectionSchema.index({ detectedAt: -1 });
// Automatically delete detection history after 24 hours
detectionSchema.index(
  { detectedAt: 1 },
  { expireAfterSeconds: 86400 }
);
detectionSchema.index({ vehicleType: 1, detectedAt: -1 });
detectionSchema.index({ cameraName: 1, detectedAt: -1 });
detectionSchema.index({ vehicleNumber: 1, detectedAt: -1 });

module.exports =
  mongoose.models.Detection ||
  mongoose.model("Detection", detectionSchema);
