/* 모든 이미지 로드 (Vite 전용) */
const modules = import.meta.glob("../assets/**/*.{png,jpg,jpeg}", {
  eager: true,
});

const IMAGES = {};

Object.keys(modules).forEach((key) => {
  const cleanKey = key.replace("../assets/", "");
  IMAGES[cleanKey] = modules[key].default;
});

// 상품 이미지가 없을 경우 사용할 기본 이미지
export const DEFAULT_IMAGE =
  `${import.meta.env.BASE_URL}images/no-image.svg`;

// NEW 상품 폴더들
export const NEW_FOLDERS = [
  "new_products/tops_f",
  "new_products/tops_m",
  "new_products/pants_f",
  "new_products/pants_m",
  "new_products/bags_f",
  "new_products/bags_m",
  "new_products/shoes_f",
  "new_products/shoes_m",
  "new_products/hats_f",
  "new_products/hats_m",
  "new_products/acc_f",
  "new_products/acc_m",
];

// SHOP 상품 폴더들
export const SHOP_FOLDERS = [
  "products/tops_f",
  "products/tops_m",
  "products/pants_f",
  "products/pants_m",
  "products/bags_f",
  "products/bags_m",
  "products/shoes_f",
  "products/shoes_m",
  "products/hats_f",
  "products/hats_m",
  "products/acc_f",
  "products/acc_m",
];

/* 상품 이미지 로더
 * NEW 상품: new_products/... 경로 매핑
 * SHOP 상품: products/... 경로 매핑
 * 이미지 정보 누락 및 매핑 실패 시 기본 이미지 반환 */
export function getImageForProduct(product) {
  if (!product) return DEFAULT_IMAGE;

  const folder = product.image_folder || "";
  const file = product.image_filename || "";

  // 이미지 정보가 없는 경우
  if (!folder || !file) return DEFAULT_IMAGE;

  let key = "";

  // NEW 및 SHOP 전체 경로 처리
  if (
    folder.startsWith("new_products/") ||
    folder.startsWith("products/")
  ) {
    key = `${folder}/${file}`;
  } else {
    key = `products/${folder}/${file}`;
  }

  const img = IMAGES[key];

  // 이미지 매핑 실패 시 기본 이미지 반환
  if (!img) {
    console.warn("이미지 매핑 실패:", key);
    return DEFAULT_IMAGE;
  }

  return img;
}