require("dotenv").config();
const express = require("express");
const cors = require("cors");

const analyzeRouter = require("./routes/analyze");
const onboardRouter = require("./routes/onboard");

const app = express();
const PORT = process.env.PORT || 4000;

// CORS 설정
const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:3000",
  "http://localhost:3000",
  "http://localhost:5173",
  // Vercel 도메인 패턴
  /\.vercel\.app$/,
];

app.use(
  cors({
    origin: (origin, callback) => {
      // origin이 없는 경우 (서버-서버 요청 등) 허용
      if (!origin) return callback(null, true);

      const isAllowed = allowedOrigins.some((allowed) => {
        if (typeof allowed === "string") return allowed === origin;
        if (allowed instanceof RegExp) return allowed.test(origin);
        return false;
      });

      if (isAllowed) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: ${origin} is not allowed`));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));

// 헬스체크
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "AI Styling Assistant API" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// 라우터
app.use("/api/analyze", analyzeRouter);
app.use("/api/onboard", onboardRouter);

// 에러 핸들러
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "서버 에러가 발생했습니다." });
});

app.listen(PORT, () => {
  console.log(`✅ 서버 실행 중: http://localhost:${PORT}`);
  if (!process.env.OPENAI_API_KEY) {
    console.warn("⚠️  OPENAI_API_KEY가 설정되지 않았습니다. .env 파일을 확인해주세요.");
  }
});

module.exports = app;
