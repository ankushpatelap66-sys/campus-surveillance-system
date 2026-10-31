
const mongoose = require("mongoose");

const recordingSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true,
    },

    filePath: {
      type: String,
      required: true,
    },

    cameraName: {
      type: String,
      default: "Parking Camera",
    },

    recordingType: {
      type: String,
      enum: ["Car", "Bike", "Mixed"],
      required: true,
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      default: null,
    },

    duration: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["Recording", "Completed"],
      default: "Completed",
    },

    fileSize: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

recordingSchema.index({ startTime: -1 });

module.exports = mongoose.model("Recording", recordingSchema);
