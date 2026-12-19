/**
 * SATU-SATUNYA LOGIKA PERHITUNGAN HARGA KONVEKSI
 * ==============================================
 * Dipakai oleh:
 * - `orderController` (POST /api/v1/orders/estimate)
 * - AI tool `calculateKonveksiQuote` (src/services/ai/tools.js)
 *
 * Jangan menduplikasi rumus harga di controller/tool lain. Semua angka
 * diskon, biaya cetak, jumbo, dan total wajib berasal dari fungsi ini.
 */

const {
  PRINT_METHODS,
  JUMBO_SURCHARGES,
  EXTRA_DESIGN_POINT_PRICE,
  ZIPPER_SURCHARGE,
  EXTRA_POCKET_OR_REFLECTOR_SURCHARGE,
  getProductById,
  getFabricByCode,
  getDiscountTier
} = require('../../data/catalog');

function formatSizeBreakdown(sizes) {
  if (!sizes) return '';
  const order = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
  return order
    .filter((key) => typeof sizes[key] === 'number' && sizes[key] > 0)
    .map((key) => `${key}: ${sizes[key]}`)
    .join(', ');
}

function resolveFabricPriceOverride(override, fabricCode) {
  if (!override || typeof override !== 'object') return null;
  const raw = override[fabricCode];
  if (raw === undefined || raw === null || raw === '') return null;
  const price = Number(raw);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

function calculateQuote(input = {}) {
  const product = getProductById(input.productId);

  if (!product) {
    throw new Error(`Produk '${input.productId}' tidak ditemukan di katalog.`);
  }

  const quantity = Number(input.quantity);
  if (!Number.isFinite(quantity) || quantity < 1) {
    throw new Error('Jumlah pesanan harus berupa angka minimal 1 pcs.');
  }

  const warnings = [];

  const selectedFabricId =
    input.fabricId && product.compatibleFabrics.includes(input.fabricId)
      ? input.fabricId
      : product.compatibleFabrics[0];

  if (input.fabricId && !product.compatibleFabrics.includes(input.fabricId)) {
    const requestedFabric = getFabricByCode(input.fabricId);
    const recommendedFabric = getFabricByCode(selectedFabricId);
    warnings.push(
      `Bahan "${requestedFabric?.name ?? input.fabricId}" kurang umum untuk ${product.name}; perhitungan dialihkan ke bahan rekomendasi "${recommendedFabric.name}".`
    );
  }

  const fabric = getFabricByCode(selectedFabricId);
  const unitBasePrice =
    resolveFabricPriceOverride(input.fabricPricesOverride, selectedFabricId) ??
    product.fabricPrices[selectedFabricId] ??
    Object.values(product.fabricPrices)[0] ??
    75000;

  const printMethodId = input.printMethod ?? product.defaultPrintMethod;
  const printSpec = PRINT_METHODS[printMethodId] ?? PRINT_METHODS[product.defaultPrintMethod];

  if (quantity < product.min_order) {
    warnings.push(
      `Minimal order (MOQ) untuk ${product.name} adalah ${product.min_order} pcs. Pesanan di bawah MOQ dapat dikenakan biaya setup sablon/pola atau penyesuaian harga konfirmasi admin.`
    );
  }

  if (quantity < printSpec.minRecommendedQty) {
    warnings.push(
      `Metode ${printSpec.name} direkomendasikan minimal ${printSpec.minRecommendedQty} pcs agar biaya cetak lebih efisien (alternatif hemat untuk <24 pcs: Sablon DTF).`
    );
  }

  const tier = getDiscountTier(quantity);
  const subtotalBase = unitBasePrice * quantity;
  const discountAmount = Math.round(
    (subtotalBase * tier.discountPercent) / 100
  );

  const printCostPerUnit = printSpec.pricePerUnit;
  const printTotal = printCostPerUnit * quantity;

  const extraDesignPoints = Math.max(0, input.extraDesignPoints ?? 0);
  const extraDesignTotal =
    extraDesignPoints * EXTRA_DESIGN_POINT_PRICE * quantity;

  const longSleeve = Boolean(input.longSleeve && product.supportsLongSleeve);
  const longSleeveCostPerUnit = longSleeve ? product.longSleeveSurcharge : 0;
  const longSleeveTotal = longSleeveCostPerUnit * quantity;

  const zipper = Boolean(input.zipper && product.supportsZipper);
  const zipperTotal = zipper ? ZIPPER_SURCHARGE * quantity : 0;

  const extraPocketOrReflector = Boolean(input.extraPocketOrReflector);
  const extraPocketTotal = extraPocketOrReflector
    ? EXTRA_POCKET_OR_REFLECTOR_SURCHARGE * quantity
    : 0;

  const jumboCounts = {
    XXL: Math.max(0, input.sizeBreakdown?.XXL ?? 0),
    '3XL': Math.max(0, input.sizeBreakdown?.['3XL'] ?? 0),
    '4XL': Math.max(0, input.sizeBreakdown?.['4XL'] ?? 0)
  };

  const sizeTotalEntered = Object.values(input.sizeBreakdown ?? {}).reduce(
    (sum, count) => sum + (typeof count === 'number' && count > 0 ? count : 0),
    0
  );
  if (sizeTotalEntered > 0 && sizeTotalEntered !== quantity) {
    warnings.push(
      `Total rincian ukuran (${sizeTotalEntered} pcs) berbeda dengan jumlah pesanan (${quantity} pcs). Tambahan ukuran jumbo tetap dihitung sesuai rincian ukuran jumbo yang dimasukkan.`
    );
  }

  const jumboSurchargeTotal =
    jumboCounts.XXL * JUMBO_SURCHARGES.XXL +
    jumboCounts['3XL'] * JUMBO_SURCHARGES['3XL'] +
    jumboCounts['4XL'] * JUMBO_SURCHARGES['4XL'];

  const totalPrice =
    subtotalBase -
    discountAmount +
    printTotal +
    extraDesignTotal +
    longSleeveTotal +
    zipperTotal +
    extraPocketTotal +
    jumboSurchargeTotal;

  const averageUnitPrice =
    quantity > 0 ? Math.round(totalPrice / quantity) : 0;
  const dpPercent = 50;
  const dpAmount = Math.round((totalPrice * dpPercent) / 100);
  const remainingAmount = totalPrice - dpAmount;

  const extraDays = quantity >= 150 ? 4 : quantity >= 80 ? 2 : 0;

  return {
    productId: product.slug,
    productName: product.name,
    fabricId: fabric.code,
    fabricName: fabric.name,
    printMethodId: printSpec.id,
    printMethodName: printSpec.name,
    quantity,
    moq: product.min_order,
    meetsMoq: quantity >= product.min_order,
    unitBasePrice,
    subtotalBase,
    discountPercent: tier.discountPercent,
    discountLabel: tier.label,
    discountAmount,
    printCostPerUnit,
    printTotal,
    extraDesignPoints,
    extraDesignCostPerPoint: EXTRA_DESIGN_POINT_PRICE,
    extraDesignTotal,
    longSleeve,
    longSleeveCostPerUnit,
    longSleeveTotal,
    zipper,
    zipperTotal,
    extraPocketOrReflector,
    extraPocketTotal,
    jumboCounts,
    jumboSurchargeTotal,
    totalPrice,
    averageUnitPrice,
    dpPercent,
    dpAmount,
    remainingAmount,
    estimatedDaysMin: product.estimatedDaysMin + extraDays,
    estimatedDaysMax: product.estimatedDaysMax + extraDays,
    sizeBreakdownSummary: formatSizeBreakdown(input.sizeBreakdown),
    warnings
  };
}

module.exports = {
  calculateQuote,
  calculateKonveksiQuote: calculateQuote,
  formatSizeBreakdown
};
