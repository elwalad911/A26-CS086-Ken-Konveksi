const seedData = require('../data/seedData.json');
const { estimateSchema } = require('../validators/requestValidator');

const formatRupiah = (angka) => {
  return new Intl.NumberFormat('id-ID').format(angka);
};

const calculateOrderEstimate = (req, res) => {
  // 1. Validasi input dengan Joi
  const { error, value } = estimateSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  const { customer_name, organization_name, product_slug, fabric_code, quantity, notes } = value;

  // 2. Cari produk dan kain di data
  const product = seedData.products.find((p) => p.slug === product_slug);
  if (!product) {
    return res.status(404).json({
      status: 'error',
      message: `Produk dengan slug '${product_slug}' tidak ditemukan`
    });
  }

  const fabric = seedData.fabrics.find((f) => f.code === fabric_code);
  if (!fabric) {
    return res.status(404).json({
      status: 'error',
      message: `Jenis bahan dengan kode '${fabric_code}' tidak ditemukan`
    });
  }

  // 3. Tentukan tier diskon berdasarkan kuantitas
  const tier =
    seedData.pricing_tiers.find((t) => quantity >= t.min_qty && quantity <= t.max_qty) ||
    seedData.pricing_tiers[0];

  // 4. Hitung harga deterministik (dibulatkan ke ribuan terdekat)
  const rawUnitPrice = (product.base_price + fabric.price_modifier) * (1 - tier.discount_percentage / 100);
  const unit_price_estimate = Math.round(rawUnitPrice / 1000) * 1000;

  const totalEstimate = unit_price_estimate * quantity;
  const estimated_min = Math.round((totalEstimate * 0.97) / 50000) * 50000;
  const estimated_max = Math.round((totalEstimate * 1.03) / 50000) * 50000;

  // 5. Susun format pesan WhatsApp sesuai §6.2 PRD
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
};

module.exports = { calculateOrderEstimate };