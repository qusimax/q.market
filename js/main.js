import { loadProductByBarcode } from './data.js';

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("searchInput");
  const searchButton = document.getElementById("searchButton");
  const sizeButtons = document.querySelectorAll(".size-btn");
  const previewArea = document.querySelector(".preview-area");
  const printButton = document.getElementById("printButton");

  // دالة عرض المنتج في المعاينة
  function displayProductPreview(product, size = "small") {
    if (!product) {
      previewArea.innerHTML = '<p style="text-align:center; color:#666;">لا توجد بيانات للعرض</p>';
      return;
    }

    const imageUrl = product.image || 'https://via.placeholder.com/150?text=No+Image';

    const oldPriceHTML = (product.originalPrice && product.originalPrice > product.price)
      ? `<p class="old-price" style="text-decoration: line-through; color: #999; font-size: 0.9em;">
           السعر القديم: ${product.originalPrice.toFixed(2)} ر.س
         </p>`
      : '';

    let containerStyle = '';
    if (size === 'small') {
      containerStyle = 'width: 180px; font-size: 14px;';
    } else if (size === 'medium') {
      containerStyle = 'width: 280px; font-size: 16px;';
    } else if (size === 'large') {
      containerStyle = 'width: 400px; font-size: 18px;';
    }

    previewArea.innerHTML = `
      <div class="product-preview" style="border: 1px solid #ddd; border-radius: 8px; padding: 10px; ${containerStyle}; text-align: center; font-family: Arial, sans-serif;">
        <img src="${imageUrl}" alt="${product.name}" style="max-width: 100%; height: auto; border-radius: 4px; margin-bottom: 8px;">
        <h3 style="margin: 6px 0;">${product.name}</h3>
        <p style="margin: 4px 0; color: #555;">باركود: ${product.parkod || product.barcode || 'غير متوفر'}</p>
        <p style="margin: 4px 0; font-weight: bold; color: #e74c3c;">السعر الحالي: ${product.price.toFixed(2)} ر.س</p>
        ${oldPriceHTML}
        ${product.description ? `<p style="margin: 6px 0; color: #777; font-size: 0.9em;">${product.description}</p>` : ''}
      </div>
    `;
  }

  // البحث عن المنتج (الدالة المعدلة)
  async function searchProduct() {
    const barcode = searchInput.value.trim();
    const selectedSize = document.querySelector(".size-btn.selected")?.dataset.size || "small";

    if (!barcode || !/^\d+$/.test(barcode)) {
      previewArea.innerHTML = '<p style="text-align: center; font-size: 1.2em; color: #666;">الرجاء إدخال باركود صحيح</p>';
      return;
    }

    previewArea.innerHTML = '<p style="text-align: center; font-size: 1.2em; color: #999;">جاري تحميل المنتج...</p>';

    const product = await loadProductByBarcode(barcode);

    if (product) {
      previewArea.innerHTML = "";
      setTimeout(() => {
        displayProductPreview(product, selectedSize);
      }, 100);
    } else {
      previewArea.innerHTML = '<p style="text-align: center; font-size: 1.2em; color: #666;">لم يتم العثور على المنتج</p>';
    }
  }

  // تحديد الحجم المحدد عند الضغط على أزرار الحجم
  sizeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      sizeButtons.forEach((btn) => btn.classList.remove("selected"));
      button.classList.add("selected");
      if (searchInput.value) {
        searchProduct();
      }
    });
  });

  // تفعيل البحث عند الضغط على زر البحث
  searchButton.addEventListener("click", searchProduct);

  // البحث عند الضغط على Enter
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      searchProduct();
    }
  });

  // الطباعة
  printButton.addEventListener("click", () => {
    const previewContent = previewArea.innerHTML;
    if (!previewContent || previewContent.includes("لم يتم العثور على المنتج")) {
      alert("الرجاء البحث عن منتج أولاً");
      return;
    }

    fetch('styles.css')
      .then(response => response.text())
      .then(styles => {
        const printWindow = window.open("", "_blank");
        printWindow.document.write(`
          <!DOCTYPE html>
          <html lang="ar" dir="rtl">
            <head>
              <meta charset="UTF-8">
              <title>طباعة البطاقة</title>
              <style>
                ${styles}
              </style>
            </head>
            <body onload="window.print(); setTimeout(() => window.close(), 300);">
              <div class="preview-area">${previewContent}</div>
            </body>
          </html>
        `);
        printWindow.document.close();
      });
  });

  window.addEventListener('beforeprint', (e) => {
    const selectedSize = document.querySelector('.size-btn.selected')?.dataset.size || "small";
    document.body.classList.remove('size-small', 'size-medium', 'size-large');

    if (selectedSize.includes('large')) {
      document.body.classList.add('size-large');
    } else if (selectedSize.includes('medium')) {
      document.body.classList.add('size-medium');
    } else {
      document.body.classList.add('size-small');
    }

    const previewContent = previewArea.innerHTML;
    if (!previewContent || previewContent.includes("لم يتم العثور على المنتج")) {
      alert("الرجاء البحث عن منتج أولاً");
      e.preventDefault();
      return;
    }
  });

  window.addEventListener('afterprint', () => {
    document.body.classList.remove('size-small', 'size-medium', 'size-large');
  });
});
