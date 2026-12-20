const catalogRepository = require('../services/database/catalogRepository');
const orderRepository = require('../services/database/orderRepository');
const { calculateQuote } = require('../services/konveksi/pricingService');
const {
  estimateSchema,
  createOrderNoteSchema,
  updateOrderNoteSchema
} = require('../validators/requestValidator');

const formatRupiah = (angka) => {
  return new Intl.NumberFormat('id-ID').format(angka);
};

// Flag opsional. Default "false" agar perilaku lama (200 + warning) tetap.
// Bila "true", pesanan di bawah MOQ produk ditolak dengan HTTP 400.
const isStrictMoqEnabled = () =>
  String(process.env.STRICT_MOQ || '').trim().toLowerCase() === 'true';

const calculateOrderEstimate = async (req, res, next) => {
  const { error, value } = estimateSchema.validate(req.body, {
    abortEarly: false
  });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  const {
    customer_name,
    organization_name,
    product_slug,
    fabric_code,
    quantity,
    color,
    color_count,
    color_breakdown,
    service_type,
    material_provider,
    use_embroidery,
    embroidery_design_count,
    size_breakdown,
    notes
  } = value;

  try {
    const [product, fabric] = await Promise.all([
      catalogRepository.getProductBySlug(product_slug),
      catalogRepository.getFabricByCode(fabric_code)
    ]);

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: `Produk dengan slug '${product_slug}' tidak ditemukan`
      });
    }

    if (!fabric) {
      return res.status(404).json({
        status: 'error',
        message: `Jenis bahan dengan kode '${fabric_code}' tidak ditemukan`
      });
    }

    const effectiveColorCount =
      color_breakdown && Object.keys(color_breakdown).length > 0
        ? Object.keys(color_breakdown).length
        : color_count || 1;
    const quantityPerColor = quantity / effectiveColorCount;

    if (
      isStrictMoqEnabled() &&
      (quantity < product.min_order || quantityPerColor < product.min_order)
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Validasi input gagal',
        errors: [
          `Minimal order (MOQ) untuk produk ini adalah ${product.min_order} pcs`
        ]
      });
    }

    // Satu-satunya sumber perhitungan harga: pricingService.
    // AI tool `calculateKonveksiQuote` memanggil fungsi yang sama.
    const quoteInput = {
      productId: product.slug,
      fabricId: fabric.code,
      quantity,
      serviceType: service_type,
      materialProvider: material_provider,
      colorCount: effectiveColorCount,
      useEmbroidery: use_embroidery,
      embroideryDesignCount: embroidery_design_count
    };
    if (color_breakdown && Object.keys(color_breakdown).length > 0) {
      quoteInput.colorBreakdown = color_breakdown;
    }
    if (
      (!product.pricing_options || product.pricing_options.length === 0) &&
      product.fabric_prices &&
      typeof product.fabric_prices === 'object' &&
      Object.keys(product.fabric_prices).length > 0
    ) {
      // Override harga hanya untuk produk non-DS (tanpa pricing_options);
      // produk DS selalu memakai rentang tarif pricing_rules live.
      quoteInput.fabricPricesOverride = product.fabric_prices;
    }
    if (
      size_breakdown &&
      typeof size_breakdown === 'object' &&
      Object.values(size_breakdown).some(
        (count) => typeof count === 'number' && count > 0
      )
    ) {
      quoteInput.sizeBreakdown = size_breakdown;
    }
    const quote = calculateQuote(quoteInput);

    const estimatedTotal = quote.totalPrice;
    const estimatedTotalMin = quote.totalPriceMin;
    const estimatedTotalMax = quote.totalPriceMax;
    const estimatedWorkDays = `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} hari kerja`;
    const normalizedColor = typeof color === 'string' ? color.trim() : '';
    const totalEstimateText =
      estimatedTotalMin !== estimatedTotalMax
        ? `Rp ${formatRupiah(estimatedTotalMin)} – Rp ${formatRupiah(estimatedTotalMax)}`
        : `Rp ${formatRupiah(estimatedTotal)}`;

    const formatted_message = [
      'Halo KEN KONVEKSI, saya ingin berkonsultasi & mengajukan estimasi pesanan kustom dari Web Katalog:',
      '',
      `*Nama Pemesan:* ${customer_name}`,
      `*Instansi/Brand:* ${organization_name || '-'}`,
      `*Kategori Produk:* ${product.name}`,
      `*Kode Produk:* ${product.product_code || product.slug}`,
      `*Pilihan Bahan:* ${fabric.name}`,
      `*Layanan:* ${quote.serviceTypeLabel}`,
      `*Penyedia Bahan:* ${quote.materialProviderLabel}`,
      ...(normalizedColor ? [`*Warna Kain:* ${normalizedColor}`] : []),
      `*Jumlah Pesanan:* ${quantity} pcs${
        quote.colorCount > 1 ? ` (${quote.colorCount} warna)` : ''
      }`,
      ...(quote.sizeBreakdownSummary
        ? [`*Rincian Ukuran:* ${quote.sizeBreakdownSummary}`]
        : []),
      ...(quote.embroidery.enabled
        ? [
            `*Bordir:* ${quote.embroidery.designCount} desain (jasa Rp ${formatRupiah(
              quote.embroidery.serviceTotal
            )}, file Rp ${formatRupiah(quote.embroidery.fileTotal)})`
          ]
        : []),
      `*Detail Tambahan:* ${notes || 'Tidak ada catatan tambahan'}`,
      '',
      `*Estimasi Total:* ${totalEstimateText}`,
      `*Estimasi DP (50%):* Rp ${formatRupiah(quote.dpAmount)}`,
      `*Status Harga:* ${quote.pricingStatusLabel}${
        quote.requiresConfirmation ? ` (${quote.pricingNote})` : ''
      }`,
      `*Estimasi Pengerjaan:* ${estimatedWorkDays}`,
      '*(Catatan: Harga final menunggu konfirmasi desain & detail produksi dari tim KEN KONVEKSI)*',
      '',
      'Mohon informasi ketersediaan jadwal produksinya. Terima kasih!'
    ].join('\n');

    const ownerWaNumber =
      process.env.OWNER_WHATSAPP_NUMBER || '6281338220515';
    const whatsapp_url = `https://wa.me/${ownerWaNumber}?text=${encodeURIComponent(formatted_message)}`;

    return res.status(200).json({
      status: 'success',
      data: {
        unit_price_estimate: quote.averageUnitPrice,
        unit_base_price: quote.unitBasePrice,
        unit_base_price_min: quote.unitBasePriceMin,
        unit_base_price_max: quote.unitBasePriceMax,
        estimated_min: estimatedTotalMin,
        estimated_max: estimatedTotalMax,
        estimated_total: estimatedTotal,
        estimated_work_days: estimatedWorkDays,
        service_type: quote.serviceType,
        material_provider: quote.materialProvider,
        pricing_status: quote.pricingStatus,
        pricing_note: quote.pricingNote,
        pricing_rule_code: quote.pricingRuleCode,
        requires_confirmation: quote.requiresConfirmation,
        formatted_message,
        whatsapp_url,
        quote
      }
    });
  } catch (error) {
    return next(error);
  }
};

const listOrders = async (req, res, next) => {
  try {
    const orders = await orderRepository.listOrders({
      status: req.query.status,
      q: req.query.q
    });
    return res.status(200).json({
      status: 'success',
      data: orders
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const getOrder = async (req, res, next) => {
  try {
    const order = await orderRepository.getOrderByIdOrCode(req.params.id);
    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Catatan pesanan tidak ditemukan'
      });
    }
    return res.status(200).json({
      status: 'success',
      data: order
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const createOrder = async (req, res, next) => {
  const { error, value } = createOrderNoteSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const order = await orderRepository.createOrder(value);
    return res.status(201).json({
      status: 'success',
      data: order
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const updateOrder = async (req, res, next) => {
  const { error, value } = updateOrderNoteSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const order = await orderRepository.updateOrder(req.params.id, value);
    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Catatan pesanan tidak ditemukan'
      });
    }
    return res.status(200).json({
      status: 'success',
      data: order
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const deleteOrder = async (req, res, next) => {
  try {
    const deleted = await orderRepository.deleteOrder(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        status: 'error',
        message: 'Catatan pesanan tidak ditemukan'
      });
    }
    return res.status(200).json({
      status: 'success',
      message: 'Catatan pesanan berhasil dihapus',
      data: deleted
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

module.exports = {
  calculateOrderEstimate,
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder
};
