require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB(); // ✅ חובה

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: true,
        credentials: true,
      },
    });

    app.locals.io = io;

    io.on("connection", (socket) => {
      socket.on("joinProperty", (propertyId) => {
        const roomPropertyId = String(propertyId || "").trim();
        if (!roomPropertyId) return;
        socket.join(`property:${roomPropertyId}`);
      });

      socket.on("leaveProperty", (propertyId) => {
        const roomPropertyId = String(propertyId || "").trim();
        if (!roomPropertyId) return;
        socket.leave(`property:${roomPropertyId}`);
      });
    });

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1); // ✅ כאן כן מתאים לצאת, כי אין שרת
  }
}

startServer();
