const catalogRepository = require('../services/database/catalogRepository');
const { calculateQuote } = require('../services/konveksi/pricingService');
const { estimateSchema } = require('../validators/requestValidator');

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

    if (isStrictMoqEnabled() && quantity < product.min_order) {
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
    const quote = calculateQuote({
      productId: product.slug,
      fabricId: fabric.code,
      quantity
    });

    const estimatedTotal = quote.totalPrice;
    const estimatedWorkDays = `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} hari kerja`;

    const formatted_message = [
      'Halo KEN KONVEKSI, saya ingin berkonsultasi & mengajukan estimasi pesanan kustom dari Web Katalog:',
      '',
      `*Nama Pemesan:* ${customer_name}`,
      `*Instansi/Brand:* ${organization_name || '-'}`,
      `*Kategori Produk:* ${product.name}`,
      `*Pilihan Bahan:* ${fabric.name}`,
      `*Jumlah Pesanan:* ${quantity} pcs`,
      `*Detail Tambahan:* ${notes || 'Tidak ada catatan tambahan'}`,
      '',
      `*Estimasi Total:* Rp ${formatRupiah(estimatedTotal)}`,
      `*Estimasi DP (50%):* Rp ${formatRupiah(quote.dpAmount)}`,
      `*Diskon Volume:* ${quote.discountPercent}% (Rp ${formatRupiah(quote.discountAmount)})`,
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
        estimated_min: estimatedTotal,
        estimated_max: estimatedTotal,
        estimated_total: estimatedTotal,
        estimated_work_days: estimatedWorkDays,
        formatted_message,
        whatsapp_url,
        quote
      }
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { calculateOrderEstimate };
