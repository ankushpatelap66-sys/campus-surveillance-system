
const { SerialPort } = require("serialport");

const port = new SerialPort({
  path: "COM7",
  baudRate: 9600,
  autoOpen: false,
});

let isConnected = false;

port.on("open", () => {
  isConnected = true;
  console.log("Arduino Connected on COM7");
});

port.on("close", () => {
  isConnected = false;
  console.log("Arduino Disconnected");
});

port.on("data", (data) => {
  console.log("Arduino:", data.toString().trim());
});

port.on("error", (error) => {
  isConnected = false;
  console.log("Arduino Serial Error:", error.message);
});

function connectArduino() {
  if (isConnected || port.isOpen) return;

  port.open((error) => {
    if (error) {
      console.log("Arduino connection failed:", error.message);
    }
  });
}

function sendArduinoCommand(command) {
  return new Promise((resolve, reject) => {
    if (!isConnected || !port.isOpen) {
      return reject(new Error("Arduino is not connected"));
    }

    if (!["OPEN", "CLOSE", "BUZZER_ON", "BUZZER_OFF"].includes(command)) {
      return reject(new Error("Invalid Arduino command"));
    }

    port.write(command + "\n", (error) => {
      if (error) return reject(error);

      port.drain((drainError) => {
        if (drainError) return reject(drainError);

        console.log("Arduino command sent:", command);
        resolve(true);
      });
    });
  });
}

if (process.env.RUN_LOCAL_ARDUINO === "true") {
  connectArduino();
}

module.exports = {
  connectArduino,
  sendArduinoCommand,
};
