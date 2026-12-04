import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import session, { type SessionOptions } from "express-session";
import Hello from "./Hello";
import Lab5 from "./Lab5/index";
import Lab6 from "./Lab6/index";
import { connectDatabase } from "./Kambaz/Database/connection";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";


const app = express();
const production = process.env.SERVER_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;
if (production && !sessionSecret) {
  throw new Error("SESSION_SECRET is required in production.");
}

app.use(
  cors({
    credentials: true,
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  })
);

const sessionOptions: SessionOptions = {
  secret: sessionSecret || "kambaz-local-development",
  resave: false,
  saveUninitialized: false
};

if (production) {
  sessionOptions.proxy = true;
  sessionOptions.cookie = {
    sameSite: "none",
    secure: true
  };
}

app.use(session(sessionOptions));
app.use(express.json());

Hello(app);
Lab5(app);
Lab6(app);
UserRoutes(app);
CourseRoutes(app);
EnrollmentRoutes(app);
ModuleRoutes(app);
AssignmentRoutes(app);

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.code === 11000) {
    res.status(400).json({ message: "Username already in use." });
    return;
  }
  if (error.name === "ValidationError" || error.name === "CastError" || error.status === 400) {
    res.status(400).json({ message: "Invalid request data." });
    return;
  }
  console.error(error.name, error.code ?? "");
  res.status(500).json({ message: "Unable to complete the request." });
};
app.use(handleError);

const port = Number(process.env.PORT) || 4000;

try {
  await connectDatabase();
  console.log("Connected to MongoDB");
} catch (error) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    console.error("Unable to create MongoDB indexes.");
    if (error instanceof Error) {
      console.error(error.message);
    }
  } else {
    console.error("Unable to connect to MongoDB. Check the database URI and network access.");
  }
  process.exit(1);
}

app.listen(port, () => {
  console.log(`Express is running at http://localhost:${port}`);
});
