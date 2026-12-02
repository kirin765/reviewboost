/**
 * Paddle 계정의 상품/가격 ID → SaaS(앱) 매핑.
 *
 * ReviewBoost 웹훅은 계정 공용 알림(destination)을 받기 때문에, ReviewBoost 가 아닌
 * 상품 결제도 함께 들어온다. 이 표가 없으면 텔레그램 알림이 "기타 상품(pro_...)" 으로
 * 표시되어 어떤 서비스 결제인지 알 수 없다.
 *
 * 새로운 SaaS 를 Paddle 에 추가하면 Paddle 상품 ID 를 여기에 등록한다.
 * (체크아웃에서 custom_data.saas 를 보내면 등록 전에도 앱 키로 식별할 수 있다.)
 */
export type SaasProduct = {
  /** 코드/환경에서 쓰는 앱 키 (예: naver-map-exporter) */
  app: string;
  /** 알림에 표시할 사람이 읽는 이름 */
  name: string;
};

/** Paddle product_id → SaaS */
export const SAAS_PRODUCTS: Record<string, SaasProduct> = {
  pro_01ky1erhgmq5n4z1g2qqwn942v: { app: "reviewboost", name: "ReviewBoost" },
  pro_01m89vwyght1jz2afagweqmgbm: { app: "naver-map-exporter", name: "네이버지도 업체목록 저장" },
  pro_01m6xnxds7wss5xgxhthhesz0n: { app: "ledgerbatch", name: "Ledgerbatch" },
  pro_01m5chkzddk8sp2sj603jhkq97: { app: "product-auto-input", name: "상품 등록 도우미" },
  pro_01m4qdmk6ztxab2e2wah01khj9: { app: "product-crawler", name: "ProductCrawler 상품 수집기" },
  pro_01m4fgbmasxww3mm5xbhc6ar5g: { app: "naver-cafe-scrap", name: "네이버 카페 스크랩" },
  pro_01m3s4xkf80ae2vrd2gx5c66sh: { app: "api-regression", name: "API Regression" },
  pro_01m2na1b49nqzkqw7efr7mryxm: { app: "reviewisa", name: "리뷰이사" },
  pro_01m0vzqeerchhv42j6z2g7288e: { app: "onnurimun", name: "온누리문방구" },
  pro_01kwcgk115y6qbxs8q8j07mcr8: { app: "sajangbu", name: "사장부" },
  pro_01kr7vf4e10tkpgb38qb1b1crt: { app: "channel-guard", name: "Channel Guard" },
  pro_01kht77345mk3tpvpkfg4ka0th: { app: "legacy-45000", name: "PRO (레거시)" },
  pro_01kh96zvqm0pwnatbwjd72c8s5: { app: "legacy-19000", name: "Basic (레거시)" }
};

/** Paddle price_id → product_id (product_id 가 payload 에 없을 때 대비) */
export const SAAS_PRICE_PRODUCTS: Record<string, string> = {
  pri_01ky1etnbsaeb0qhvwfzq9dt9y: "pro_01ky1erhgmq5n4z1g2qqwn942v",
  pri_01m89vwyydmxre5y7ky55cysv5: "pro_01m89vwyght1jz2afagweqmgbm",
  pri_01m6xp0bxq43g3kb8q0xj5qqd9: "pro_01m6xnxds7wss5xgxhthhesz0n",
  pri_01m6cx37wr0fxtg3xdh5g0e88s: "pro_01kwcgk115y6qbxs8q8j07mcr8",
  pri_01m5cm63qqtrkt4h1r1v6tyydq: "pro_01m5chkzddk8sp2sj603jhkq97",
  pri_01m4qdmkmy2sdf8v3ctg7n5hf7: "pro_01m4qdmk6ztxab2e2wah01khj9",
  pri_01m4fgdrzx382yqdq47mfh5hk2: "pro_01m4fgbmasxww3mm5xbhc6ar5g",
  pri_01m3s4yyr8193ygk563amk36m7: "pro_01m3s4xkf80ae2vrd2gx5c66sh",
  pri_01m2na3bcr1d6sgdc24z5smfts: "pro_01m2na1b49nqzkqw7efr7mryxm",
  pri_01m0vzsfaxrh7r019fj5rbdhpc: "pro_01m0vzqeerchhv42j6z2g7288e",
  pri_01kwcgn6nj5ga1ryrx4fxv4r0q: "pro_01kwcgk115y6qbxs8q8j07mcr8",
  pri_01kr7vgtfzbt3rhjw2rw98zytf: "pro_01kr7vf4e10tkpgb38qb1b1crt",
  pri_01kr7vg6y5veq88mj3zb4g5k1s: "pro_01kr7vf4e10tkpgb38qb1b1crt",
  pri_01kht798fd0pbx8tr635yh9gpa: "pro_01kht77345mk3tpvpkfg4ka0th",
  pri_01kh97207evfqmw3b7b6ffnmpa: "pro_01kh96zvqm0pwnatbwjd72c8s5"
};

/** 앱 키 → SaaS (체크아웃 custom_data.saas 로 넘어온 경우) */
export const SAAS_APPS: Record<string, SaasProduct> = Object.values(SAAS_PRODUCTS).reduce(
  (acc, product) => {
    acc[product.app] = product;
    return acc;
  },
  {} as Record<string, SaasProduct>
);

/**
 * 결제가 어떤 SaaS 의 것인지 판별한다.
 * 우선순위: product_id → price_id 의 product → custom_data.saas → 미등록.
 */
export function resolveSaasProduct(args: {
  productId?: string | null;
  priceId?: string | null;
  customData?: Record<string, unknown> | null;
}): SaasProduct | null {
  const productId = String(args.productId ?? "").trim();
  if (productId && SAAS_PRODUCTS[productId]) return SAAS_PRODUCTS[productId];

  const priceId = String(args.priceId ?? "").trim();
  const priceProductId = priceId ? SAAS_PRICE_PRODUCTS[priceId] : undefined;
  if (priceProductId && SAAS_PRODUCTS[priceProductId]) return SAAS_PRODUCTS[priceProductId];

  const app = String(args.customData?.saas ?? args.customData?.app ?? "").trim();
  if (app && SAAS_APPS[app]) return SAAS_APPS[app];
  if (app) return { app, name: app };

  return null;
}
