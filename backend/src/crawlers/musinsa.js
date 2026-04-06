const axios = require("axios");
const cheerio = require("cheerio");

/**
 * 무신사 상품 페이지에서 상품 정보를 크롤링합니다.
 * 상품 이름, 브랜드, 소재, 설명, 이미지 URL 등을 추출합니다.
 */
async function crawlMusinsaProduct(url) {
  try {
    // 무신사 상품 URL에서 상품 ID 추출
    const productIdMatch = url.match(/(?:goods|products)\/(\d+)/);
    if (!productIdMatch) {
      throw new Error("유효한 무신사 상품 URL이 아닙니다.");
    }
    const productId = productIdMatch[1];

    // 무신사 상품 API (공개 데이터)
    const apiUrl = url.includes("/products/")
      ? `https://www.musinsa.com/products/${productId}`
      : `https://www.musinsa.com/app/goods/${productId}`;

    const headers = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
      Referer: "https://www.musinsa.com/",
    };

    const response = await axios.get(apiUrl, { headers, timeout: 15000 });
    const $ = cheerio.load(response.data);

    // 상품명
    const productName =
      $(".product_title").first().text().trim() ||
      $("h2.product-detail__name").first().text().trim() ||
      $('[class*="product-name"]').first().text().trim() ||
      $("title").text().replace(" | 무신사", "").trim();

    // 브랜드
    const brand =
      $(".product_title .brandname").first().text().trim() ||
      $('[class*="brand"]').first().text().trim() ||
      "";

    // 상품 이미지
    const mainImage =
      $(".product-img img").first().attr("src") ||
      $("#detail_main_big_img").attr("src") ||
      $('[class*="product-image"] img').first().attr("src") ||
      "";

    // 상품 설명 수집
    const descriptionParts = [];

    // 소재 정보
    const materialSection = $("*")
      .filter((_, el) => {
        const text = $(el).text();
        return (
          text.includes("소재") ||
          text.includes("Material") ||
          text.includes("원단")
        );
      })
      .first()
      .closest("tr, li, div")
      .text()
      .trim();

    if (materialSection) {
      descriptionParts.push(`소재: ${materialSection.slice(0, 200)}`);
    }

    // 상품 상세 설명
    const detailDesc = $(".goods-description, .product-description, #detail_desc")
      .first()
      .text()
      .trim()
      .slice(0, 500);
    if (detailDesc) {
      descriptionParts.push(`설명: ${detailDesc}`);
    }

    // 핏, 사이즈 정보
    const fitInfo = $("*")
      .filter((_, el) => {
        const text = $(el).text();
        return (
          text.includes("핏") ||
          text.includes("fit") ||
          text.includes("루즈") ||
          text.includes("슬림") ||
          text.includes("오버사이즈")
        );
      })
      .first()
      .text()
      .trim()
      .slice(0, 300);
    if (fitInfo) {
      descriptionParts.push(`핏 정보: ${fitInfo}`);
    }

    // 카테고리
    const category =
      $(".product_title .category").first().text().trim() ||
      $('[class*="category"]').first().text().trim() ||
      $(".breadcrumb").text().trim() ||
      "";

    // 가격
    const price =
      $(".product_price .sale_price, .product-detail__price").first().text().trim() ||
      $('[class*="price"]').first().text().trim() ||
      "";

    // 태그들 (스타일, 소재 힌트)
    const tags = [];
    $(".tags a, .hash-tags a, [class*='tag'] a").each((_, el) => {
      const tag = $(el).text().trim();
      if (tag && tag.length < 20) tags.push(tag);
    });

    const crawledData = {
      productId,
      url: apiUrl,
      productName: productName || "상품명을 찾을 수 없습니다",
      brand: brand || "",
      category: category || "",
      price: price || "",
      mainImage: mainImage || "",
      material: materialSection || "소재 정보 없음",
      description: descriptionParts.join("\n") || "상세 설명 없음",
      tags: tags.slice(0, 10),
    };

    return crawledData;
  } catch (error) {
    console.error("크롤링 에러:", error.message);
    throw new Error(`상품 정보를 가져오는 데 실패했습니다: ${error.message}`);
  }
}

module.exports = { crawlMusinsaProduct };
