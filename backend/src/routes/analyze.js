const express = require("express");
const router = express.Router();
const { crawlMusinsaProduct } = require("../crawlers/musinsa");
const { analyzeProduct, styleChat } = require("../services/openai");

/**
 * POST /api/analyze
 * 상품 URL을 받아 크롤링 후 AI 분석 결과 반환
 */
router.post("/", async (req, res) => {
  const { url, userProfile, conversationHistory } = req.body;

  if (!url) {
    return res.status(400).json({ error: "상품 URL을 입력해주세요." });
  }

  // 무신사 URL 검증
  if (!url.includes("musinsa.com")) {
    return res.status(400).json({
      error: "현재 무신사(musinsa.com) 상품 URL만 지원합니다.",
    });
  }

  try {
    // 1. 상품 정보 크롤링
    console.log(`크롤링 시작: ${url}`);
    const productData = await crawlMusinsaProduct(url);
    console.log(`크롤링 완료: ${productData.productName}`);

    // 2. ChatGPT로 체형 맞춤 분석
    const analysis = await analyzeProduct(productData, userProfile, conversationHistory);

    res.json({
      success: true,
      product: {
        name: productData.productName,
        brand: productData.brand,
        category: productData.category,
        price: productData.price,
        image: productData.mainImage,
        url: productData.url,
        material: productData.material,
        tags: productData.tags,
      },
      analysis,
    });
  } catch (error) {
    console.error("분석 에러:", error);
    res.status(500).json({
      error: error.message || "상품 분석 중 오류가 발생했습니다.",
    });
  }
});

/**
 * POST /api/analyze/chat
 * 분석 후 추가 질문 처리
 */
router.post("/chat", async (req, res) => {
  const { message, userProfile, conversationHistory } = req.body;

  if (!message) {
    return res.status(400).json({ error: "메시지를 입력해주세요." });
  }

  try {
    const response = await styleChat(message, userProfile, conversationHistory);
    res.json({ success: true, response });
  } catch (error) {
    console.error("채팅 에러:", error);
    res.status(500).json({ error: "응답 생성 중 오류가 발생했습니다." });
  }
});

module.exports = router;
