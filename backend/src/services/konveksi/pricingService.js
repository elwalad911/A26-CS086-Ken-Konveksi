/**
 * SATU-SATUNYA LOGIKA PERHITUNGAN HARGA KONVEKSI
 * ==============================================
 * Dipakai oleh:
 * - `orderController` (POST /api/v1/orders/estimate)
 * - AI tool `calculateKonveksiQuote` (src/services/ai/tools.js)
 *
 * Sumber tarif: dataset DS (`aturan_harga_tunggal.csv`) melalui katalog
 * kanonik `src/data/catalog.js`. Jangan menduplikasi rumus harga di
 * controller/tool lain.
 *
 * Aturan utama dataset DS:
 * - Produksi & ongkos proses: minimal 12 pcs per warna (ukuran boleh campur).
 * - Stok: boleh mulai 1 pcs sesuai ketersediaan.
 * - Bordir: Rp15.000/pcs + Rp35.000/desain untuk pesanan 1–100 pcs;
 *   biaya file gratis mulai 101 pcs.
 * - Tarif dapat berupa rentang min–maks; kedua batas dihitung terpisah.
 * - Tidak ada diskon volume pada dataset DS.
 */

const {
  PRINT_METHODS,
  EMBROIDERY_PRICING,
  MATERIAL_PROVIDER_LABELS,
  PRICING_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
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

function toSafeInteger(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

function normalizeServiceType(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function normalizeMaterialProvider(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function resolveFabricPriceOverride(override, selectedFabricCode) {
  if (!override || typeof override !== 'object') return null;
  const raw =
    override[selectedFabricCode] ??
    override[String(selectedFabricCode ?? '').toLowerCase()];
  if (raw === undefined || raw === null || raw === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function pickRule(rules, requestedService, requestedProvider) {
  if (rules.length === 0) return null;

  const exact = rules.find(
    (rule) =>
      (!requestedService || rule.service_type === requestedService) &&
      (!requestedProvider || rule.material_provider === requestedProvider)
  );
  if (exact) return exact;

  if (requestedService) {
    const byService = rules.find((rule) => rule.service_type === requestedService);
    if (byService) return byService;
  }

  if (requestedProvider) {
    const byProvider = rules.find(
      (rule) => rule.material_provider === requestedProvider
    );
    if (byProvider) return byProvider;
  }

  return rules[0];
}

function calculateEmbroidery(quantity, input) {
  const rawDesignCount =
    input.embroideryDesignCount ??
    input.embroidery_design_count ??
    input.designCount ??
    input.design_count ??
    input.embroidery?.designCount ??
    input.embroidery?.design_count;

  const explicitEnabled =
    input.useEmbroidery ??
    input.use_embroidery ??
    input.embroidery?.enabled ??
    (typeof input.embroidery === 'boolean' ? input.embroidery : undefined);

  const designCount = Math.max(0, toSafeInteger(rawDesignCount, 0));
  const enabled = Boolean(explicitEnabled) || designCount > 0;

  if (!enabled) {
    return {
      enabled: false,
      designCount: 0,
      servicePricePerPcs: EMBROIDERY_PRICING.servicePricePerPcs,
      serviceTotal: 0,
      filePricePerDesign: 0,
      fileTotal: 0,
      total: 0,
      freeFile: quantity >= EMBROIDERY_PRICING.freeFileThreshold
    };
  }

  const resolvedDesignCount = Math.max(1, designCount);
  const freeFile = quantity >= EMBROIDERY_PRICING.freeFileThreshold;
  const filePricePerDesign = freeFile
    ? 0
    : EMBROIDERY_PRICING.filePricePerDesignUnder100;
  const serviceTotal = quantity * EMBROIDERY_PRICING.servicePricePerPcs;
  const fileTotal = resolvedDesignCount * filePricePerDesign;

  return {
    enabled: true,
    designCount: resolvedDesignCount,
    servicePricePerPcs: EMBROIDERY_PRICING.servicePricePerPcs,
    serviceTotal,
    filePricePerDesign,
    fileTotal,
    total: serviceTotal + fileTotal,
    freeFile
  };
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
      `Bahan "${requestedFabric?.name ?? input.fabricId}" kurang umum untuk ${product.name}; perhitungan dialihkan ke bahan rekomendasi "${recommendedFabric?.name ?? selectedFabricId}".`
    );
  }

  const fabric = getFabricByCode(selectedFabricId) ?? {
    code: selectedFabricId,
    name: selectedFabricId
  };

  const requestedService = normalizeServiceType(
    input.serviceType ?? input.service_type
  );
  const requestedProvider = normalizeMaterialProvider(
    input.materialProvider ?? input.material_provider
  );

  const rule = pickRule(product.pricingOptions, requestedService, requestedProvider);
  if (!rule) {
    throw new Error(`Aturan harga untuk produk '${product.slug}' belum tersedia.`);
  }

  if (requestedService && rule.service_type !== requestedService) {
    warnings.push(
      `Layanan "${SERVICE_TYPE_LABELS[requestedService] ?? requestedService}" tidak memiliki aturan khusus untuk ${product.name}; perhitungan memakai layanan "${SERVICE_TYPE_LABELS[rule.service_type] ?? rule.service_type}".`
    );
  }

  if (requestedProvider && rule.material_provider !== requestedProvider) {
    warnings.push(
      `Penyedia bahan "${MATERIAL_PROVIDER_LABELS[requestedProvider] ?? requestedProvider}" tidak memiliki aturan khusus untuk ${product.name}; perhitungan memakai aturan "${MATERIAL_PROVIDER_LABELS[rule.material_provider] ?? rule.material_provider}".`
    );
  }

  const colorBreakdown =
    input.colorBreakdown ?? input.color_breakdown ?? input.colorQuantities;
  const hasColorBreakdown =
    colorBreakdown &&
    typeof colorBreakdown === 'object' &&
    !Array.isArray(colorBreakdown) &&
    Object.keys(colorBreakdown).length > 0;

  const colorBreakdownValues = hasColorBreakdown
    ? Object.values(colorBreakdown).map((value) => Math.max(0, toSafeInteger(value, 0)))
    : [];
  const colorCount = hasColorBreakdown
    ? Math.max(1, Object.keys(colorBreakdown).length)
    : Math.max(
        1,
        toSafeInteger(input.colorCount ?? input.color_count, 1)
      );

  if (hasColorBreakdown) {
    const breakdownTotal = colorBreakdownValues.reduce((sum, value) => sum + value, 0);
    if (breakdownTotal !== quantity) {
      warnings.push(
        `Total rincian warna (${breakdownTotal} pcs) berbeda dengan jumlah pesanan (${quantity} pcs).`
      );
    }
  }

  const isStock = rule.service_type === 'stok';
  const minimumPerColor = isStock ? 1 : rule.min_quantity;
  const quantityPerColor = hasColorBreakdown
    ? Math.min(...colorBreakdownValues)
    : quantity / colorCount;

  const meetsTotalMinimum = quantity >= rule.min_quantity;
  const meetsPerColorMinimum = isStock || quantityPerColor >= minimumPerColor;
  const meetsMoq = isStock
    ? quantity >= 1
    : meetsTotalMinimum && meetsPerColorMinimum;

  if (!meetsMoq) {
    if (!meetsTotalMinimum) {
      warnings.push(
        `Minimal order (MOQ) untuk ${product.name} adalah ${rule.min_quantity} pcs. Pesanan di bawah MOQ dapat dikenakan penyesuaian harga konfirmasi admin.`
      );
    }
    if (!meetsPerColorMinimum) {
      const perColorText = Number.isInteger(quantityPerColor)
        ? quantityPerColor
        : quantityPerColor.toFixed(2);
      warnings.push(
        `MOQ produksi ${product.name} adalah ${minimumPerColor} pcs per warna. Saat ini hanya ${perColorText} pcs per warna dari ${colorCount} warna. Ukuran boleh dicampur dalam satu warna.`
      );
    }
  }

  if (rule.status_rule !== 'terkunci') {
    warnings.push(
      `${PRICING_STATUS_LABELS[rule.status_rule] ?? rule.status_rule}: ${rule.notes}`
    );
  }

  if (quantity > rule.max_quantity) {
    warnings.push(
      `Jumlah pesanan melebihi cakupan aturan harga ${rule.rule_code} (maksimal ${rule.max_quantity} pcs). Konfirmasi ulang tarif ke admin.`
    );
  }

  const overridePrice = resolveFabricPriceOverride(
    input.fabricPricesOverride,
    selectedFabricId
  );
  const unitBasePriceMin =
    overridePrice ?? Math.max(0, Number(rule.min_unit_price) || 0);
  const unitBasePriceMax =
    overridePrice ??
    Math.max(unitBasePriceMin, Number(rule.max_unit_price) || 0);
  const unitBasePrice = unitBasePriceMax;

  const subtotalBaseMin = unitBasePriceMin * quantity;
  const subtotalBaseMax = unitBasePriceMax * quantity;
  const subtotalBase = subtotalBaseMax;

  const tier = getDiscountTier(quantity);
  const discountPercent = tier.discountPercent;
  const discountAmountMin = Math.round((subtotalBaseMin * discountPercent) / 100);
  const discountAmountMax = Math.round((subtotalBaseMax * discountPercent) / 100);

  const embroidery = calculateEmbroidery(quantity, input);

  const extraDesignPoints = 0;
  const extraDesignTotal = 0;
  const longSleeve = false;
  const longSleeveCostPerUnit = 0;
  const longSleeveTotal = 0;
  const zipper = false;
  const zipperTotal = 0;
  const extraPocketOrReflector = false;
  const extraPocketTotal = 0;

  const jumboCounts = { XXL: 0, '3XL': 0, '4XL': 0 };
  const sizeTotalEntered = Object.values(input.sizeBreakdown ?? {}).reduce(
    (sum, count) => sum + (typeof count === 'number' && count > 0 ? count : 0),
    0
  );
  if (sizeTotalEntered > 0 && sizeTotalEntered !== quantity) {
    warnings.push(
      `Total rincian ukuran (${sizeTotalEntered} pcs) berbeda dengan jumlah pesanan (${quantity} pcs).`
    );
  }
  const jumboSurchargeTotal = 0;

  const totalPriceMin =
    subtotalBaseMin -
    discountAmountMin +
    embroidery.total +
    jumboSurchargeTotal;
  const totalPriceMax =
    subtotalBaseMax -
    discountAmountMax +
    embroidery.total +
    jumboSurchargeTotal;
  const totalPrice = totalPriceMax;

  const averageUnitPriceMin =
    quantity > 0 ? Math.round(totalPriceMin / quantity) : 0;
  const averageUnitPrice = quantity > 0 ? Math.round(totalPrice / quantity) : 0;
  const dpPercent = 50;
  const dpAmountMin = Math.round((totalPriceMin * dpPercent) / 100);
  const dpAmount = Math.round((totalPrice * dpPercent) / 100);
  const remainingAmountMin = totalPriceMin - dpAmountMin;
  const remainingAmount = totalPrice - dpAmount;

  const printMethodId = embroidery.enabled ? 'bordir-standar' : 'polos';
  const printSpec = PRINT_METHODS[printMethodId] ?? PRINT_METHODS.polos;

  return {
    productId: product.slug,
    productCode: product.product_code,
    productName: product.name,
    category: product.category,
    model: product.model,
    fabricId: fabric.code,
    fabricName: fabric.name,
    serviceType: rule.service_type,
    serviceTypeLabel:
      SERVICE_TYPE_LABELS[rule.service_type] ?? rule.service_type,
    materialProvider: rule.material_provider,
    materialProviderLabel:
      MATERIAL_PROVIDER_LABELS[rule.material_provider] ?? rule.material_provider,
    pricingRuleCode: rule.rule_code,
    pricingStatus: rule.status_rule,
    pricingStatusLabel:
      PRICING_STATUS_LABELS[rule.status_rule] ?? rule.status_rule,
    pricingNote: rule.notes,
    requiresConfirmation: rule.status_rule !== 'terkunci',
    printMethodId,
    printMethodName: printSpec.name,
    quantity,
    colorCount,
    quantityPerColor,
    moq: rule.min_quantity,
    meetsMoq,
    minQuantity: rule.min_quantity,
    maxQuantity: rule.max_quantity,
    unitBasePrice,
    unitBasePriceMin,
    unitBasePriceMax,
    subtotalBase,
    subtotalBaseMin,
    subtotalBaseMax,
    discountPercent,
    discountLabel: tier.label,
    discountAmount: discountAmountMax,
    discountAmountMin,
    discountAmountMax,
    printCostPerUnit: 0,
    printTotal: 0,
    embroidery,
    extraDesignPoints,
    extraDesignCostPerPoint: 0,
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
    totalPriceMin,
    totalPriceMax,
    averageUnitPrice,
    averageUnitPriceMin,
    dpPercent,
    dpAmount,
    dpAmountMin,
    remainingAmount,
    remainingAmountMin,
    estimatedDaysMin: product.estimatedDaysMin,
    estimatedDaysMax: product.estimatedDaysMax,
    sizeBreakdownSummary: formatSizeBreakdown(input.sizeBreakdown),
    warnings
  };
}

module.exports = {
  calculateQuote,
  calculateKonveksiQuote: calculateQuote,
  calculateEmbroidery,
  formatSizeBreakdown
};
