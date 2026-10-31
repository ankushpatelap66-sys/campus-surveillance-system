
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Recording = require("../Recording");

// ==========================================
// RECORDING STORAGE
// ==========================================

const recordingsFolder = path.join(
  __dirname,
  "../uploads/recordings"
);

if (!fs.existsSync(recordingsFolder)) {
  fs.mkdirSync(recordingsFolder, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, recordingsFolder);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("video/")) {
      cb(null, true);
    } else {
      cb(new Error("Only video files are allowed"));
    }
  },
});

// ==========================================
// UPLOAD RECORDING
// ==========================================

router.post("/upload", upload.single("video"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Video file is required",
      });
    }

    const { recordingType, cameraName, startTime, endTime } =
      req.body;

    if (!["Car", "Bike", "Mixed"].includes(recordingType)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Invalid recording type",
      });
    }

    const start = startTime ? new Date(startTime) : new Date();

    if (Number.isNaN(start.getTime())) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Invalid start time",
      });
    }

    const end = endTime ? new Date(endTime) : null;

    if (end && (Number.isNaN(end.getTime()) || end < start)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Invalid end time",
      });
    }

    const duration = end
      ? Math.max(0, Math.round((end - start) / 1000))
      : 0;

    const recording = await Recording.create({
      fileName: req.file.filename,
      filePath: req.file.path,
      cameraName: cameraName || "Parking Camera",
      recordingType,
      startTime: start,
      endTime: end,
      duration,
      status: "Completed",
      fileSize: req.file.size,
    });

    res.status(201).json({
      success: true,
      message: "Recording uploaded successfully",
      recording,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    console.error("Recording upload error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload recording",
    });
  }
});

// ==========================================
// GET RECORDING HISTORY
// ==========================================

router.get("/", async (req, res) => {
  try {
    const recordings = await Recording.find()
      .sort({ startTime: -1 })
      .limit(500);

    res.status(200).json({
      success: true,
      total: recordings.length,
      recordings,
    });
  } catch (error) {
    console.error("Recording history error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch recordings",
    });
  }
});

// ==========================================
// PLAY RECORDING
// ==========================================

// ==========================================
// PLAY RECORDING (Range Support)
// ==========================================

router.get("/play/:id", async (req, res) => {
  try {
    const recording = await Recording.findById(req.params.id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Recording not found",
      });
    }

    const videoPath = path.resolve(recording.filePath);

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        success: false,
        message: "Video file not found on this system",
      });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = Number(parts[0]);
      const end = parts[1] ? Number(parts[1]) : fileSize - 1;

      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 ||
        end < start ||
        end >= fileSize
      ) {
        return res.status(416).set({
          "Content-Range": `bytes */${fileSize}`,
        }).end();
      }

      const chunkSize = end - start + 1;

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": "video/webm",
      });

      fs.createReadStream(videoPath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        "Content-Length": fileSize,
        "Accept-Ranges": "bytes",
        "Content-Type": "video/webm",
      });

      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error("Recording playback error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to play recording",
    });
  }
});

// ==========================================
// DELETE RECORDING
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    const recording = await Recording.findById(req.params.id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Recording not found",
      });
    }

    if (fs.existsSync(recording.filePath)) {
      fs.unlinkSync(recording.filePath);
    }

    await Recording.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Recording deleted successfully",
    });
  } catch (error) {
    console.error("Recording delete error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete recording",
    });
  }
});

module.exports = router;
