const express = require("express");
const router = express.Router();
const { onboardingChat } = require("../services/openai");

/**
 * POST /api/onboard/chat
 * 온보딩 대화형 체형 정보 수집
 */
router.post("/chat", async (req, res) => {
  const { message, conversationHistory } = req.body;

  if (!message) {
    return res.status(400).json({ error: "메시지를 입력해주세요." });
  }

  try {
    const response = await onboardingChat(message, conversationHistory || []);

    // PROFILE_COMPLETE 감지
    const isComplete = response.includes("PROFILE_COMPLETE");

    // JSON 프로필 파싱 시도
    let profile = null;
    if (isComplete) {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          profile = JSON.parse(jsonMatch[0]);
        } catch (e) {
          console.error("프로필 JSON 파싱 실패:", e);
        }
      }
    }

    // 응답에서 PROFILE_COMPLETE와 JSON 제거하여 사용자에게 보여줄 메시지 정리
    const cleanResponse = response
      .replace("PROFILE_COMPLETE", "")
      .replace(/\{[\s\S]*\}/, "")
      .trim();

    res.json({
      success: true,
      response: cleanResponse || "프로필이 저장되었습니다! 이제 상품 링크를 붙여넣어 분석을 시작해보세요.",
      isComplete,
      profile,
    });
  } catch (error) {
    console.error("온보딩 에러:", error);
    res.status(500).json({ error: "응답 생성 중 오류가 발생했습니다." });
  }
});

/**
 * GET /api/onboard/first
 * 온보딩 첫 메시지 반환
 */
router.get("/first", (req, res) => {
  res.json({
    message:
      "안녕하세요! 저는 AI 스타일링 비서예요 👋\n\n무신사 상품 링크를 보내주시면 \"이 옷이 내 체형에 실제로 어떻게 보일지\" 솔직하게 분석해드릴게요.\n\n먼저 몇 가지 여쭤볼게요. 키와 평소에 입으시는 사이즈를 알 수 있을까요? (예: 163cm, 상의 M, 하의 27)",
  });
});

module.exports = router;
