const catalogRepository = require('../services/database/catalogRepository');
const { estimateSchema } = require('../validators/requestValidator');

const formatRupiah = (angka) => {
  return new Intl.NumberFormat('id-ID').format(angka);
};

const calculateOrderEstimate = async (req, res, next) => {
  const { error, value } = estimateSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  const { customer_name, organization_name, product_slug, fabric_code, quantity, notes } = value;

  try {
    const [product, fabric, pricingTiers] = await Promise.all([
      catalogRepository.getProductBySlug(product_slug),
      catalogRepository.getFabricByCode(fabric_code),
      catalogRepository.getPricingTiers()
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

    const tiers =
      Array.isArray(pricingTiers) && pricingTiers.length > 0
        ? pricingTiers
        : [
            {
              min_qty: 1,
              max_qty: 50000,
              discount_percentage: 0,
              estimated_days: '7-10 hari kerja'
            }
          ];

    const tier =
      tiers.find((t) => quantity >= t.min_qty && quantity <= t.max_qty) ||
      tiers[0];

    const rawUnitPrice = (product.base_price + fabric.price_modifier) * (1 - tier.discount_percentage / 100);
    const unit_price_estimate = Math.round(rawUnitPrice / 1000) * 1000;

    const totalEstimate = unit_price_estimate * quantity;
    const estimated_min = Math.round((totalEstimate * 0.97) / 50000) * 50000;
    const estimated_max = Math.round((totalEstimate * 1.03) / 50000) * 50000;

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
      `*Estimasi Biaya Indikatif:* Rp ${formatRupiah(estimated_min)} - Rp ${formatRupiah(estimated_max)}`,
      '*(Catatan: Harga final menunggu konfirmasi desain & detail produksi dari tim KEN KONVEKSI)*',
      '',
      'Mohon informasi ketersediaan jadwal produksinya. Terima kasih!'
    ].join('\n');

    const ownerWaNumber = process.env.OWNER_WHATSAPP_NUMBER || '6281338220515';
    const whatsapp_url = `https://wa.me/${ownerWaNumber}?text=${encodeURIComponent(formatted_message)}`;

    return res.status(200).json({
      status: 'success',
      data: {
        unit_price_estimate,
        estimated_min,
        estimated_max,
        estimated_work_days: tier.estimated_days,
        formatted_message,
        whatsapp_url
      }
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { calculateOrderEstimate };
