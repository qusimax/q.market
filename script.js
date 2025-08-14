document.addEventListener("DOMContentLoaded", async () => {
  const searchInput = document.getElementById("searchInput");
  const searchButton = document.getElementById("searchButton");
  const sizeButtons = document.querySelectorAll(".size-btn");
  const previewArea = document.querySelector(".preview-area");
  const printButton = document.getElementById("printButton");

  // تحميل بيانات الولاء والخصومات عند بدء التطبيق
  let loyaltyData = null;
  try {
    loyaltyData = await loadLoyaltyDiscounts();
    if (loyaltyData) {
      console.log("تم تحميل بيانات الولاء والخصومات بنجاح");
    }
  } catch (error) {
    console.error("خطأ في تحميل بيانات الولاء والخصومات:", error);
  }

  // قاعدة البيانات المبسطة مع تصنيف المنتجات
  const products = {
    items: [
      {
        name: " بقلاوة مباس 150 جرام",
        price: 19.8,
        originalPrice: 25.8,
        category: "products", // منتجات
        parkod: "123456",
      },
      {
        name: "معكرونة الفخامة",
        price: 11.8,
        originalPrice: 19.8,
        category: "products", // منتجات
      },
      {
        name: "فجل ابيض",
        price: 1.8,
        originalPrice: 2.8,
        category: "vegetables", // خضار
      },
      {
        name: "افندي مصري",
        price: 9.5,
        originalPrice: 13.5,
        category: "vegetables", // خضار
      },
      {
        name: "طماطم",
        price: 3.5,
        originalPrice: 4.5,
        category: "vegetables",
        quantity: "1 كيلو",
      },
      {
        name: "خيار",
        price: 2.5,
        originalPrice: 3.5,
        category: "vegetables",
        quantity: "1 كيلو",
      },
      {
        name: "بطاطس",
        price: 1.8,
        originalPrice: 2.5,
        category: "vegetables",
        quantity: "1 كيلو",
      },
    ],
  };

  // Ensure current price is always less than the original price
  products.items.forEach((item) => {
    if (item.price >= item.originalPrice) {
      console.warn(
        `Invalid pricing for product: ${item.name}. Current price (${item.price}) should be less than original price (${item.originalPrice}).`
      );
      item.price = item.originalPrice - 0.01; // Adjust to ensure validity
    }
  });

  // تحديد الحجم المحدد
  sizeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // إزالة التحديد من جميع الأزرار
      sizeButtons.forEach((btn) => btn.classList.remove("selected"));
      // إضافة التحديد للزر المختار
      button.classList.add("selected");
      // تحديث المعاينة إذا كان هناك منتج تم البحث عنه
      if (searchInput.value) {
        searchProduct();
      }
    });
  });

  // البحث عن المنتج
async function searchProduct() {
  const searchTerm = searchInput.value.trim();
  const selectedSize = document.querySelector(".size-btn.selected").dataset.size;

  try {
    // عرض رسالة تحميل
    previewArea.innerHTML = "جاري البحث...";

    // الحصول على البيانات من API
    const response = await fetch(`https://odoo.qmart.me/api/v1/product/barcode/${searchTerm}`);

    if (!response.ok) {
      throw new Error('لم يتم العثور على المنتج');
    }

    const productData = await response.json();
    console.log('Product Data:', productData);

    if (productData && productData.data) {
      // الحصول على اسم المنتج وتنظيفه
      let productName = productData.data.name || 'غير معروف';
      const isVegetable = productName.trim().startsWith('الخضار');

      if (isVegetable) {
        productName = productName.replace(/^الخضار\s*/, '').trim();
      }

      // تحديد الكمية من العروض إذا وجدت
      let quantity = "";
      if (productData.data.promotions && productData.data.promotions.length > 0) {
        const minQty = productData.data.promotions[0].rules[0].minimum_qty;
        if (minQty) {
          quantity = String(minQty);
        }
      }

      // هل الحجم المختار من نوع عرض؟
      const isOfferSize = selectedSize.includes("Offer");
      
      // تعريف متغير promotion قبل استخدامه
      const promotion = productData.data.promotions && productData.data.promotions.length > 0 ? 
        productData.data.promotions[0] : null;

      // إنشاء كائن المنتج مع البيانات المطلوبة
      const product = {
        name: productName,
        price_offers: promotion ? parseFloat(promotion.program_price_after) || 0 : 0,
        price: isOfferSize 
          ? (promotion ? parseFloat(promotion.program_price_after) || 0 : 0)
          : parseFloat(productData.data.list_price) || 0,
        originalPrice: parseFloat(productData.data.standard_price) || 0,
        category: isVegetable ? 'vegetables' : 'products',
        barcode: productData.data.barcode || searchTerm,
        quantity: quantity,
      };
      
      // طباعة البيانات للتأكد من صحتها
      console.log('Final product data:', {
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        category: product.category,
        isVegetable: isVegetable,
        quantity: product.quantity
      });

        // إزالة المحتوى القديم أولاً
        previewArea.innerHTML = "";

        // إضافة المحتوى الجديد بعد فترة قصيرة للحصول على تأثير سلس
        setTimeout(() => {
          displayProductPreview(product, selectedSize);
        }, 100);
      } else {
        previewArea.innerHTML =
          '<p style="text-align: center; font-size: 1.2em; color: #666;">لم يتم العثور على المنتج</p>';
      }
    } catch (error) {
      console.error('Error fetching product:', error);
      previewArea.innerHTML = `<p style="color: red;">${error.message}</p>`;
    }
  }

  // عرض معاينة المنتج
  function displayProductPreview(product, size) {
    const template = createProductDisplay(product, size);
    previewArea.innerHTML = template;

    // تحديث العناصر الجديدة بتأثير بصري
    const productData = previewArea.querySelector(".product-data");
    if (productData) {
      productData.style.opacity = "0";
      setTimeout(() => {
        productData.style.transition = "opacity 0.3s ease-in";
        productData.style.opacity = "1";
        // ضبط حجم النص بعد إضافة العناصر للصفحة
        adjustFontSize();
      }, 50);
    }
  }

  // تفعيل تحرير السعر السابق
  window.startPriceEdit = function(priceDiv) {
    // البدء دائماً بخانة الآحاد
    const unitsSpan = priceDiv.querySelector('.price-units-1');
    makeEditableUnits(unitsSpan);
  };

  // تفعيل تحرير خانة الآحاد
  window.makeEditableUnits = function(unitsSpan) {
    const input = unitsSpan.parentElement.querySelector('.manual-price-units');
    unitsSpan.style.visibility = 'hidden';
    input.style.display = 'inline-block';
    input.style.left = unitsSpan.offsetLeft + 'px';
    input.value = '';
    input.focus();
  };

  // تفعيل تحرير خانة العشرات
  window.makeEditableTens = function(tensSpan) {
    const input = tensSpan.parentElement.querySelector('.manual-price-tens');
    tensSpan.style.visibility = 'hidden';
    input.style.display = 'inline-block';
    input.value = '';
    input.focus();
  };

  // تحديث خانة الآحاد والانتقال إلى العشرات
  window.handleEnterUnits = function(event, input) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const value = input.value;
      if (value !== '') {
        const units = parseInt(value);
        if (!isNaN(units) && units >= 0 && units <= 99) {
          const priceDiv = input.parentElement;
          const unitsSpan = priceDiv.querySelector('.price-units-1');
          unitsSpan.textContent = units.toString().padStart(2, '0');
          input.style.display = 'none';
          unitsSpan.style.visibility = 'visible';

          // الانتقال تلقائياً إلى تحرير العشرات
          const tensSpan = priceDiv.querySelector('.price-tens-1');
          makeEditableTens(tensSpan);
        }
      }
    }
  };

  // تحديث خانة العشرات وإنهاء التحرير
  window.updateTens = function(input) {
    const priceDiv = input.parentElement;
    const tensSpan = priceDiv.querySelector('.price-tens-1');
    const unitsSpan = priceDiv.querySelector('.price-units-1');
    const tens = parseInt(input.value);
    
    if (!isNaN(tens) && tens >= 0) {
      const newPrice = tens + (parseInt(unitsSpan.textContent) / 100);
      const currentPrice = getCurrentPrice();
      
      if (newPrice <= currentPrice) {
        alert('يجب أن يكون السعر السابق أكبر من السعر الحالي');
        return;
      }

      tensSpan.textContent = tens.toString();
    }
    
    input.style.display = 'none';
    tensSpan.style.visibility = 'visible';
  };

  // التعامل مع ضغط Enter في خانة العشرات
  window.handleEnterTens = function(event, input) {
    if (event.key === 'Enter') {
      event.preventDefault();
      input.blur(); // إنهاء التحرير
    }
  };

  function createProductDisplay(item, size) {
    const isOffer = size.includes("Offer");
    const isSmall = size.toLowerCase().includes("small");
    const isVegetable = item.category === "vegetables";
    
    // تحديد مصدر الصورة بناءً على نوع المنتج وحجم العرض
    let imageSrc;
    if (isVegetable) {
        // للخضار: اختيار بين عدد وكيلو حسب وجود عرض
        imageSrc = isOffer ? "عدد.png" : "كيلو.png";
    } else {
        // للمنتجات: اختيار الصورة حسب الحجم والعرض
        if (isSmall) {
            imageSrc = isOffer ? "منتجات صغير بعرض.png" : "منتجات صغير بدون عرض.png";
        } else {
            imageSrc = isOffer ? "C:\\Users\\user\\Desktop\\تسعير - Copy\\تسعير\\منتجات بعرض.png" : "C:\\Users\\user\\Desktop\\تسعير - Copy\\تسعير\\منتجات بدون عرض.png";
        }
    }

    // تحضير الكمية للعرض
    let quantityValue = "";
    if (item.quantity) {
        quantityValue = String(item.quantity);
    }
    
    const quantityHtml = quantityValue ? `<div class="quantity">${quantityValue}</div>` : "";

    // تحديد الستايل حسب نوع المنتج والحجم
    const styles = isVegetable ? {
      // ستايل الخضار
      container: 'position: relative;',
      productName: `
        width: 300px;
        height: 60px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 5px;
        text-align: center;
        direction: rtl;
        font-weight: bold;
        margin-right: 15px;
        position: absolute;
        top: -500px;
        right: 96px;
        font-size: 22px;
      `,
      priceDisplay: 'width: 765px; position: relative; top: 0; left: 0; transform: translate(0%, -120%);',
      imageStyle: 'width: 100%; height: auto; max-width: 800px;'
    } : {
      // ستايل المنتجات
      container: 'position: relative;',
      productName: `
        width: 300px;
        height: 60px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 5px;
        text-align: center;
        direction: rtl;
        font-weight: bold;
        margin-right: 15px;
        position: absolute;
        top: ${isSmall ? '-976px' : '-750px'};
        right: ${isSmall ? '262px' : '96px'};
        font-size: ${isSmall ? '18px' : '22px'};
      `,
      priceDisplay: `width: 765px; position: relative; top: 0; left: 0; transform: translate(0%, ${isSmall ? '-135%' : '-145%'});`,
      imageStyle: `width: 100%; height: auto; ${isSmall ? 'max-width: 600px;' : ''}`
    };    return `
      <div class="product-preview ${item.category} ${isOffer ? "offer" : "normal"} ${isSmall ? "small" : ""}">
        <div class="product-data">
          <img src="${imageSrc}" alt="${item.name}" class="logo-image">
          <div class="product-info">
            <div class="product-name">${item.name}</div>
            ${quantityHtml}
          </div>
          <div class="price-display">
            <div class="original-price" style="position: relative;" onclick="startPriceEdit(this)">
              <span class="price-units-1" style="cursor: pointer;">
                ${(item.originalPrice % 1).toFixed(2).substring(2)}
              </span>
              <span class="price-separator" style="cursor: default;">.</span>
              <span class="price-tens-1" style="cursor: pointer;">
                ${Math.floor(item.originalPrice)}
              </span>
              <input type="number" 
                     class="manual-price-units" 
                     min="0" 
                     max="99"
                     style="
                       display: none;
                       position: absolute;
                       width: 40px;
                       height: 100%;
                       font-size: inherit;
                       text-align: center;
                       border: 2px solid #4CAF50;
                       background: white;
                       color: inherit;
                       font-family: inherit;
                       z-index: 1;
                     "
                     onkeypress="handleEnterUnits(event, this)"
              >
              <input type="number" 
                     class="manual-price-tens" 
                     min="0"
                     style="
                       display: none;
                       position: absolute;
                       right: 0;
                       width: 60px;
                       height: 100%;
                       font-size: inherit;
                       text-align: center;
                       border: 2px solid #4CAF50;
                       background: white;
                       color: inherit;
                       font-family: inherit;
                       z-index: 1;
                     "
                     onblur="updateTens(this)"
                     onkeypress="handleEnterTens(event, this)"
              >
            </div>
            <div class="current-price">
              <span class="price-units">${(item.price % 1).toFixed(2).substring(2)}</span>
              <span class="price-separator">.</span>
              <span class="price-tens">${Math.floor(item.price)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // دالة لضبط حجم النص تلقائياً
  function adjustFontSize() {
    const productNames = document.querySelectorAll('.product-name');
    productNames.forEach(nameDiv => {
      const container = nameDiv;
      const text = nameDiv.textContent;
      let fontSize = 35; // حجم الخط الافتراضي

      // ضبط حجم الخط حتى يتناسب مع المساحة المتاحة
      while ((container.scrollHeight > container.clientHeight || container.scrollWidth > container.clientWidth) && fontSize > 12) {
        fontSize--;
        container.style.fontSize = `${fontSize}px`;
      }

      // تكبير الخط إذا كان النص صغيراً جداً
      while (container.scrollHeight < container.clientHeight * 0.7 && container.scrollWidth < container.clientWidth * 0.7 && fontSize < 36) {
        fontSize++;
        container.style.fontSize = `${fontSize}px`;
      }
    });
  }

  // Función específica para ajustar el tamaño de fuente para adaptarse a la impresión A4
  function adjustFontSizeForPrinting() {
    const productName = document.querySelector('.product-name');
    if (!productName) return;
    
    // Obtener el tamaño seleccionado
    const selectedSize = document.querySelector(".size-btn.selected").dataset.size;
    const isSmallSize = selectedSize.toLowerCase().includes("small");
    
    if (isSmallSize) {
      // Ajustar el tamaño de fuente en función de la longitud del texto
      const textLength = productName.textContent.length;
      
      if (textLength > 30) {
        productName.style.fontSize = '14px';
      } else if (textLength > 20) {
        productName.style.fontSize = '16px';
      } else {
        productName.style.fontSize = '18px';
      }
    }
  }

  // Función لتحضير العرض للطباعة على ورقة A4
  function prepareForA4Printing() {
    const previewContent = previewArea.innerHTML;
    if (!previewContent || previewContent.includes("لم يتم العثور على المنتج")) {
      alert("الرجاء البحث عن منتج أولاً");
      return null;
    }
    
    // Ajustar el tamaño de fuente قبل الطباعة
    adjustFontSizeForPrinting();
    
    // Obtener el tamaño seleccionado
    const selectedSize = document.querySelector(".size-btn.selected").dataset.size;
    const isSmallSize = selectedSize.toLowerCase().includes("small");
    
    // Crear una ventana de impresión personalizada para A4
    const printWindow = window.open("", "_blank");
    return { printWindow, isSmallSize };
  }

  // تفعيل البحث عند الضغط على زر البحث
  searchButton.addEventListener("click", searchProduct);

  // البحث عند الضغط على Enter
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      searchProduct();
    }
  });

  // تفعيل تحرير السعر
  window.makeEditable = function(priceDiv) {
    const input = priceDiv.querySelector('.manual-price');
    const spans = priceDiv.querySelectorAll('span');
      // إظهار حقل الإدخال مع الحفاظ على ظهور الأرقام
    input.style.display = 'block';
    input.style.background = 'rgba(255, 255, 255, 0.5)'; // خلفية شفافة
    input.focus();
  };

  // تحديث السعر عند الخروج من حقل الإدخال
  window.updatePrice = function(input) {
    const priceDiv = input.parentElement;
    const spans = priceDiv.querySelectorAll('span');
    const newPrice = parseFloat(input.value);

    if (!isNaN(newPrice)) {
      const currentPrice = getCurrentPrice();
      
      if (newPrice <= currentPrice) {
        alert('يجب أن يكون السعر السابق أكبر من السعر الحالي');
        return;
      }

      // تحديث الأرقام المعروضة
      const units = priceDiv.querySelector('.price-units-1');
      const tens = priceDiv.querySelector('.price-tens-1');
      
      units.textContent = (newPrice % 1).toFixed(2).substring(2);
      tens.textContent = Math.floor(newPrice);
    }    // إخفاء حقل الإدخال فقط
    input.style.display = 'none';
  };

  // التعامل مع ضغط Enter
  window.handleEnter = function(event, input) {
    if (event.key === 'Enter') {
      event.preventDefault();
      input.blur();
    }
  };

  // الحصول على السعر الحالي
  function getCurrentPrice() {
    const currentPriceDiv = document.querySelector('.current-price');
    if (currentPriceDiv) {
      const tens = parseFloat(currentPriceDiv.querySelector('.price-tens').textContent);
      const units = parseFloat('0.' + currentPriceDiv.querySelector('.price-units').textContent);
      return tens + units;
    }
    return 0;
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

  // --- منطقة الطباعة المُعدَّلة للحجم الصغير ---
  // if (printButton) {
  //   printButton.addEventListener("click", () => {
  //     const printInfo = prepareForA4Printing();
  //     if (!printInfo) return;
      
  //     const { printWindow, isSmallSize } = printInfo;
      
  //     fetch('styles.css')
  //       .then(response => response.text())
  //       .then(styles => {
  //         printWindow.document.write(`
  //           <!DOCTYPE html>
  //           <html lang="ar" dir="rtl">
  //             <head>
  //               <meta charset="UTF-8">
  //               <title>طباعة البطاقة</title>
  //               <style>
  //                 ${styles}
                  
  //                 /* تحسينات إضافية للطباعة على ورقة A4 */
  //                 @page {
  //                   size: A4;
  //                   margin: 0;
  //                 }
                  
  //                 body {
  //                   margin: 0;
  //                   padding: 0;
  //                   background: white;
  //                   display: flex;
  //                   align-items: center;
  //                   justify-content: center;
  //                   height: 100vh;
  //                 }
                  
  //                 .preview-area {
  //                   display: flex;
  //                   align-items: center;
  //                   justify-content: center;
  //                   width: 21cm;
  //                   height: 29.7cm;
  //                   margin: 0 auto;
  //                   overflow: hidden;
  //                   page-break-inside: avoid;
  //                 }
                  
  //                 .product-preview {
  //                   transform-origin: center center;
  //                   ${isSmallSize ? 'transform: scale(0.95);' : ''}
  //                 }
                  
  //                 .product-preview.small .product-name {
  //                   max-width: 300px;
  //                   overflow: hidden;
  //                   text-overflow: ellipsis;
  //                 }
  //               </style>
  //             </head>
  //             <body onload="setTimeout(() => { window.print(); setTimeout(() => window.close(), 500); }, 300);">
  //               <div class="preview-area">${previewArea.innerHTML}</div>
  //             </body>
  //           </html>
  //         `);
  //         printWindow.document.close();
  //       })
  //       .catch(error => {
  //         console.error('Error loading styles for printing:', error);
  //         alert('حدث خطأ أثناء محاولة الطباعة');
  //         printWindow.close();
  //       });
  //   });
  // }

  // إضافة معالج حدث للطباعة
  window.addEventListener('beforeprint', (e) => {
    // التحقق من وجود محتوى للطباعة
    const previewContent = previewArea.innerHTML;
    if (!previewContent || previewContent.includes("لم يتم العثور على المنتج")) {
      alert("الرجاء البحث عن منتج أولاً");
      e.preventDefault();
      return;
    }
  });

  window.addEventListener('afterprint', () => {
    // لا حاجة لإجراء أي شيء هنا بعد الآن
  });

  // Function to dynamically update sizes and positions of product data
  function updateProductStyles({
    nameSize,
    priceSize,
    originalPriceSize,
    topOffset,
    leftOffset,
  }) {
    const styleElement = document.getElementById("dynamic-styles");
    if (!styleElement) {
      const newStyle = document.createElement("style");
      newStyle.id = "dynamic-styles";
      document.head.appendChild(newStyle);
    }
  }

  // تحديث معالج أحداث أزرار الحجم
  sizeButtons.forEach(button => {
    button.addEventListener("click", () => {
      const size = button.getAttribute("data-size");
      if (loyaltyData && loyaltyData.offers) {
        updatePreviewWithLoyalty(size, loyaltyData.offers);
      } else {
        // تحديث المعاينة بالحجم المحدد عند عدم وجود بيانات ولاء
        if (searchInput.value) {
          searchProduct();
        }
      }
    });
  });

  // دالة تحديث العرض مع بيانات الولاء
  function updatePreviewWithLoyalty(size, offers) {
    const selectedProducts = products.items.filter(product => {
      // تطبيق العروض والخصومات من بيانات الولاء
      const offer = offers.find(o => o.productId === product.parkod);
      if (offer) {
        product.price = calculateDiscountedPrice(product.originalPrice, offer.discount);
      }
      return true; // يمكنك إضافة شروط تصفية إضافية هنا
    });

    // تحديث العرض حسب الحجم المحدد
    updatePreviewDisplay(size, selectedProducts);
  }

  // دالة حساب السعر بعد الخصم
  function calculateDiscountedPrice(originalPrice, discount) {
    return originalPrice * (1 - discount / 100);
  }

  // دالة تحديث عرض المنتجات
  function updatePreviewDisplay(size, products) {
    previewArea.innerHTML = ""; // مسح العرض الحالي
    
    // إنشاء وتحديث العرض حسب الحجم والمنتجات
    products.forEach(product => {
      const productElement = createProductElement(product, size);
      previewArea.appendChild(productElement);
    });
  }
});