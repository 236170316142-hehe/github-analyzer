const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const compression = require("compression");
const analyzeRoute = require("./routes/analyze");
const compareRoute = require("./routes/compare");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8787;

app.use(compression());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "github-developer-analyzer-backend" });
});

app.use("/api/analyze", analyzeRoute);
app.use("/api/compare", compareRoute);

app.use((error, _req, res, _next) => {
  const upstreamStatus = error?.response?.status;
  const status = error?.name === "ZodError" ? 400 : upstreamStatus || 500;
  const upstreamUrl = error?.config?.url || "";

  let message =
    error?.response?.data?.error?.message ||
    error?.message ||
    "Unknown server error occurred.";

  if (upstreamStatus === 404 && upstreamUrl.includes("/users/")) {
    message = "GitHub username not found. Please check the username and try again.";
  } else if (upstreamStatus === 404 && upstreamUrl.includes("anthropic.com")) {
    message =
      "Claude API route/model was not found. Verify ANTHROPIC_API_KEY and model access, or remove the key to use fallback mode.";
  } else if (upstreamStatus === 401 && upstreamUrl.includes("anthropic.com")) {
    message = "Anthropic API key is invalid or missing required access.";
  } else if (upstreamStatus === 401 || upstreamStatus === 403) {
    message = "GitHub API denied the request. Check GITHUB_TOKEN or rate limits.";
  }

  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Backend listening at http://localhost:${PORT}`);
});
