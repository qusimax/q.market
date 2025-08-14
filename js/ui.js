function createProductDisplay(item, size) {
  const isOffer = size.includes("Offer");
  const isSmall = size.toLowerCase().includes("small");
  const isVegetable = item.category === "vegetables";

  // تحديد مصدر الصورة بناءً على نوع المنتج والحجم
  let imageSrc;
  if (isVegetable) {
    // للخضار: اختيار بين عدد وكيلو حسب وجود عرض
    imageSrc = isOffer ? "تسعير/عدد.png" : "تسعير/كيلو.png";
  } else {
    // للمنتجات: اختيار الصورة حسب الحجم والعرض
    if (isSmall) {
      imageSrc = isOffer ? "منتجات صغير بعرض.png" : "منتجات صغير بدون عرض.png";
    } else {
       imageSrc = isOffer ? "C:\\Users\\user\\Desktop\\تسعير - Copy\\تسعير\\منتجات بعرض.png" : "C:\\Users\\user\\Desktop\\تسعير - Copy\\تسعير\\منتجات بدون عرض.png";
    }
  }  // استخراج الكمية من حقل quantity فقط
  let quantityValue = "";
  if (item.quantity) {
      const num = parseInt(item.quantity, 10);
      if (!isNaN(num)) {
          quantityValue = String(num);
      }
  }
  const quantityHtml = quantityValue ? `<div class="quantity">${quantityValue}</div>` : "";

  return `    <div class="product-preview ${item.category} ${isOffer ? "offer" : "normal"} ${isSmall ? "small" : ""}">
      <div class="product-data">
        <img src="${imageSrc}" alt="${item.name}" class="logo-image">
        <div class="product-info">
          <div class="product-name">${item.name}</div>
          ${quantityHtml}
        </div>
        <div class="price-display">
          <div class="original-price">
            <span class="price-units-1">${(item.originalPrice % 1).toFixed(2).substring(2)}</span>
            <span class="price-separator">.</span>
            <span class="price-tens-1">${Math.floor(item.originalPrice)}</span>
          </div>
          <div class="current-price">
            <span class="price-units">${(item.price % 1).toFixed(2).substring(2)}</span>
            <span class="price-separator">.</span>
            <span class="price-tens">${Math.floor(item.price)}</span>
          </div>
        </div>
      </div>
    </div>`;
}

// عرض معاينة المنتج
function displayProductPreview(product, size) {
  const previewArea = document.querySelector(".preview-area");
  const template = createProductDisplay(product, size);
  previewArea.innerHTML = template;

  // تحديث العناصر الجديدة بتأثير بصري
  const productData = previewArea.querySelector(".product-data");
  if (productData) {
    productData.style.opacity = "0";
    setTimeout(() => {
      productData.style.transition = "opacity 0.3s ease-in";
      productData.style.opacity = "1";
    }, 50);
  }
}

// Function to dynamically update sizes and positions of product data
function updateProductStyles({ nameSize, priceSize, originalPriceSize, topOffset, leftOffset }) {
  const styleElement = document.getElementById("dynamic-styles");
  if (!styleElement) {
    const newStyle = document.createElement("style");
    newStyle.id = "dynamic-styles";
    document.head.appendChild(newStyle);
  }
}

// تم نقل جميع الأنماط إلى ملف CSS
