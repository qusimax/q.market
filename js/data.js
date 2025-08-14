// جلب بيانات منتج من خلال الباركود
export async function loadProductByBarcode(barcode) {
  const url = `https://odoo.qmart.me/api/v1/product/barcode/${barcode}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`فشل تحميل المنتج (HTTP ${response.status})`);
    }

    const data = await response.json();

    // مثال للتأكد من أن السعر الحالي أقل من السعر الأصلي
    if (data.price && data.originalPrice && data.price >= data.originalPrice) {
      console.warn(`سعر غير منطقي للمنتج: ${data.name}`);
      data.price = data.originalPrice - 0.01;
    }
    

    return data;

  } catch (error) {
    console.error("خطأ أثناء تحميل بيانات المنتج:", error);
    return null;
  }
}
