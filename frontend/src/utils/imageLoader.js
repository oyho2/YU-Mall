/*모든 이미지 로드 (Vite 전용)
 * import.meta.glob 사용 시 '../assets/...' 경로만 허용됨 */
const modules = import.meta.glob("../assets/**/*.{png,jpg,jpeg}", {
  eager: true,
});

const IMAGES = {};
Object.keys(modules).forEach((key) => {

  const cleanKey = key.replace("../assets/", "");
  IMAGES[cleanKey] = modules[key].default;
});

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

/*
 상품 이미지 로더 
 - NEW 상품은 new_products/... 경로 매핑
 - SHOP 상품은 products/... 경로 자동 매핑
 - 폴더 오류, 파일명 오류가 있으면 null 반환
 */
export function getImageForProduct(product) {
  if (!product) return null;

  const folder = product.image_folder || "";
  const file = product.image_filename || "";
  if (!folder || !file) return null;

  let key = "";

  // NEW 상품
  if (folder.startsWith("new_products")) {
    key = `${folder}/${file}`;
  }
  // SHOP 상품
  else {
    key = `products/${folder}/${file}`;
  }

  const img = IMAGES[key];

  if (!img) {
    console.warn("이미지 매핑 실패:", key);
  }

  return img || null;
}
