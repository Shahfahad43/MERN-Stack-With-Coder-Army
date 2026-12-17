require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const mongoDB = require("./config/mongodb");
const authRoutes = require("./routes/auth.routes");
const problemRoutes = require("./routes/problem.routes");
const submissionRoutes = require("./routes/submission.routes");
const adminProblemRoutes = require("./routes/problem.admin.route");
const editorialVideoRoutes = require("./routes/editorialVideo.route");
const askMasterRoutes = require("./routes/askMaster.route");

const app = express();
const PORT = 5000;

// 1. Configure CORS FIRST
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// 2. Body and cookie parsing
app.use(express.json());
app.use(cookieParser());

// 3. Routes
app.use("/auth", authRoutes);
app.use("/problems", problemRoutes);
app.use("/submissions", submissionRoutes);
app.use("/admin", adminProblemRoutes);
app.use("/video", editorialVideoRoutes);
app.use("/ask-master", askMasterRoutes);

const startServer = async () => {
  await mongoDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
