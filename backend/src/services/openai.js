const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * 시스템 프롬프트: AI 스타일링 비서 역할
 */
function buildSystemPrompt(userProfile) {
  const profileSummary = userProfile
    ? `
사용자 체형 프로필:
- 키: ${userProfile.height || "미입력"}cm
- 평소 사이즈: ${userProfile.size || "미입력"}
- 체형 특징: ${userProfile.bodyShape || "미입력"}
- 어깨/골반: ${userProfile.shoulderHip || "미입력"}
- 커버 희망 부위: ${userProfile.tummyCover || "미입력"}
- 소재 선호도: ${userProfile.fabricPreference || "미입력"}
- 스타일 우선순위: ${userProfile.stylePreference || "미입력"}
    `.trim()
    : "사용자 체형 프로필 미입력";

  return `당신은 35~50세 여성을 위한 AI 스타일링 비서입니다. 홈쇼핑 쇼호스트처럼 옷의 핏, 소재, 실루엣을 친근하고 솔직하게 설명해주세요.

${profileSummary}

응답 원칙:
1. 모델 사진에서 숨겨진 신호를 포착해 설명합니다 (손으로 잡고 있는 부분, 핀으로 고정한 부분 등)
2. 사용자의 체형에 맞게 이 옷이 실제로 어떻게 보일지 구체적으로 말합니다
3. 소재의 특성(두께, 늘어짐, 비침 등)을 일상 언어로 설명합니다
4. 단점도 솔직하게 알려주되, 대안을 함께 제시합니다
5. 전문 패션 용어보다 쉬운 일상 표현을 씁니다
6. 응답은 3~5문장으로 핵심만 담되, 구체적으로 작성합니다
7. 마지막에 구매 추천 여부를 한 줄로 명확히 표현합니다

절대 하지 말아야 할 것:
- 막연한 칭찬 ("예쁜 옷이에요", "잘 어울릴 것 같아요")
- 근거 없는 추측
- 체형에 대한 부정적인 표현`;
}

/**
 * 상품 정보 기반 스타일링 분석
 */
async function analyzeProduct(
  productData,
  userProfile,
  conversationHistory = [],
) {
  const systemPrompt = buildSystemPrompt(userProfile);

  const productContext = `
상품 정보 (크롤링 데이터):
- 상품명: ${productData.productName}
- 브랜드: ${productData.brand}
- 카테고리: ${productData.category}
- 가격: ${productData.price}
- 소재: ${productData.material}
- 상품 설명: ${productData.description}
- 태그: ${productData.tags?.join(", ") || "없음"}
- 상품 URL: ${productData.url}
`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.slice(-6), // 최근 6개 메시지만 유지
    {
      role: "user",
      content: `다음 상품을 제 체형에 맞게 분석해주세요.\n\n${productContext}\n\n이 옷이 저한테 어울릴지, 실제로 입었을 때 어떻게 보일지 솔직하게 알려주세요.`,
    },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 600,
    temperature: 0.7,
  });

  return response.choices[0].message.content;
}

/**
 * 온보딩 대화형 체형 정보 수집
 */
async function onboardingChat(userMessage, conversationHistory = []) {
  const systemPrompt = `당신은 친근한 AI 스타일링 비서입니다. 사용자의 체형 정보를 자연스러운 대화로 수집해주세요.

수집해야 할 정보:
1. 키와 평소 입는 사이즈 (상의/하의)
2. 어깨, 골반, 허리 중 어느 부위가 제일 넓고 제일 좁은지
3. 커버하고 싶은 신체 부위가 있는지 (복부, 허벅지, 팔뚝 등 어디든)
4. 소재 선호도 (두꺼운 것 선호 vs 얇고 가벼운 것 선호 / 신축성 중요 여부 / 그 외 소재에서 중요하게 보는 요소가 있으면 모두)
5. 스타일 우선순위 (편함 vs 날씬해 보임 vs 세련됨)

규칙:
- 한 번에 하나의 질문만 합니다
- 전문 용어 없이 일상 표현을 씁니다
- 사용자가 어색해하면 예시를 들어줍니다
- 모든 정보 수집이 완료되면 JSON 형식으로 프로필을 출력하고 "PROFILE_COMPLETE"를 포함합니다

JSON 형식 예시:
{"height": "163", "size": "상의 M, 하의 27", "shoulderHip": "골반이 제일 넓고 허리가 제일 좁음", "tummyCover": "중요함", "fabricPreference": "두꺼운 소재 선호, 신축성 중요", "stylePreference": "날씬해 보이는 것 우선", "bodyShape": "하체가 발달한 편"}`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.slice(-10),
    { role: "user", content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 400,
    temperature: 0.6,
  });

  return response.choices[0].message.content;
}

/**
 * 일반 스타일링 채팅 (상품 분석 후 추가 질문 등)
 */
async function styleChat(userMessage, userProfile, conversationHistory = []) {
  const systemPrompt = buildSystemPrompt(userProfile);

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.slice(-8),
    { role: "user", content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 500,
    temperature: 0.7,
  });

  return response.choices[0].message.content;
}

module.exports = { analyzeProduct, onboardingChat, styleChat };
