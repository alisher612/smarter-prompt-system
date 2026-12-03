
import app from "./app.js";
import connectDB from "./config/database.js";
import env from "./config/env.js";

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(env.PORT, () => {
      console.log(
        `Smarter Prompt System API running on port ${env.PORT}`
      );

      console.log(
        `Health check: http://localhost:${env.PORT}/api/v1/health`
      );
    });

    return server;
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
