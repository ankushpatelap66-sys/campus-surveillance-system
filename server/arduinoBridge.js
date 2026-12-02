
const { SerialPort } = require("serialport");
const axios = require("axios");
const dotenv = require("dotenv");

dotenv.config({ path: __dirname + "/.env" });

const API_URL =
  process.env.ARDUINO_API_URL ||
  "https://campus-surveillance-backend.onrender.com/api";

const BRIDGE_SECRET = process.env.ARDUINO_BRIDGE_SECRET;

const port = new SerialPort({
  path: "COM7",
  baudRate: 9600,
  autoOpen: false,
});

let isPolling = false;

const headers = {
  "x-bridge-secret": BRIDGE_SECRET,
};

function connectArduino() {
  return new Promise((resolve, reject) => {
    if (port.isOpen) return resolve();

    port.open((error) => {
      if (error) return reject(error);

      console.log("Arduino Connected on COM7");
      resolve();
    });
  });
}

function sendCommand(command) {
  return new Promise((resolve, reject) => {
    if (!port.isOpen) {
      return reject(new Error("Arduino is not connected"));
    }

    port.write(command + "\n", (error) => {
      if (error) return reject(error);

      port.drain((drainError) => {
        if (drainError) return reject(drainError);

        console.log("Command sent to Arduino:", command);
        resolve();
      });
    });
  });
}

async function checkCommands() {
  if (isPolling) return;
  isPolling = true;

  try {
    const response = await axios.get(
      `${API_URL}/automation/arduino/commands/next`,
      { headers, timeout: 15000 }
    );

    const command = response.data.command;

    if (!command) return;

    console.log("New command:", command.command);

    try {
      await sendCommand(command.command);

      await axios.post(
        `${API_URL}/automation/arduino/commands/${command._id}/ack`,
        { success: true },
        { headers }
      );

      console.log("Command completed:", command.command);
    } catch (error) {
      console.error("Arduino command failed:", error.message);

      await axios.post(
        `${API_URL}/automation/arduino/commands/${command._id}/ack`,
        { success: false, error: error.message },
        { headers }
      );
    }
  } catch (error) {
    console.log("Backend connection:", error.message);
  } finally {
    isPolling = false;
  }
}

async function startBridge() {
  if (!BRIDGE_SECRET) {
    console.error("ARDUINO_BRIDGE_SECRET is missing in .env");
    process.exit(1);
  }

  try {
    await connectArduino();
    console.log("Arduino Bridge Started");
    console.log("Connecting to Render Backend...");

    await checkCommands();
    setInterval(checkCommands, 2000);
  } catch (error) {
    console.error("Bridge startup failed:", error.message);
    process.exit(1);
  }
}

port.on("error", (error) => {
  console.error("Arduino Serial Error:", error.message);
});

port.on("close", () => {
  console.log("Arduino disconnected");
});

startBridge();
