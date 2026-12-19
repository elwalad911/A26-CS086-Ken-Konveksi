/**
 * Helper katalog & pesan WhatsApp untuk AI Consultant.
 * Data produk/kain/harga berasal dari `src/data/catalog.js` (single source).
 * Perhitungan harga berasal dari `pricingService.js`.
 */

const {
  KONVEKSI_FABRICS,
  KONVEKSI_PRODUCTS,
  PRINT_METHODS,
  DISCOUNT_TIERS,
  JUMBO_SURCHARGES,
  EXTRA_DESIGN_POINT_PRICE,
  ZIPPER_SURCHARGE,
  EXTRA_POCKET_OR_REFLECTOR_SURCHARGE,
  EMBROIDERY_PRICING,
  GLOBAL_PRICING_RULES,
  FAQS,
  getDiscountTier
} = require('../../data/catalog');
const {
  calculateQuote,
  formatSizeBreakdown
} = require('./pricingService');

function normalizeWhatsappNumber(raw) {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '6281338220515';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

function getKonveksiConfig() {
  return {
    brandName:
      process.env.KONVEKSI_NAME?.trim() ||
      process.env.NEXT_PUBLIC_KONVEKSI_NAME?.trim() ||
      'Ken Konveksi',
    city:
      process.env.KONVEKSI_CITY?.trim() ||
      process.env.NEXT_PUBLIC_KONVEKSI_CITY?.trim() ||
      'Bandung & Jabodetabek',
    whatsappNumber: normalizeWhatsappNumber(
      process.env.KONVEKSI_WHATSAPP_NUMBER ||
        process.env.OWNER_WHATSAPP_NUMBER ||
        process.env.NEXT_PUBLIC_KONVEKSI_WA
    ),
    dpPercentage: 50
  };
}

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Math.round(amount));
}

function calculateKonveksiQuote(input) {
  return calculateQuote(input);
}

function getCatalogOverview() {
  const config = getKonveksiConfig();
  return {
    brandName: config.brandName,
    location: config.city,
    products: Object.values(KONVEKSI_PRODUCTS).map((product) => ({
      id: product.id,
      productCode: product.product_code,
      slug: product.slug,
      name: product.name,
      category: product.category,
      categoryName: product.category_name,
      model: product.model,
      material: product.material,
      moq: product.moq,
      estimatedWorkDays: `${product.estimatedDaysMin}–${product.estimatedDaysMax} hari kerja`,
      serviceTypes: product.service_types,
      pricingOptions: product.pricingOptions,
      fabrics: product.compatibleFabrics.map((fabricId) => ({
        id: fabricId,
        name: KONVEKSI_FABRICS[fabricId]?.name ?? fabricId,
        gsm: KONVEKSI_FABRICS[fabricId]?.gsm ?? '',
        basePrice: product.fabricPrices[fabricId]
      })),
      highlights: product.highlights
    })),
    fabrics: Object.values(KONVEKSI_FABRICS),
    printMethods: Object.values(PRINT_METHODS),
    embroideryPricing: EMBROIDERY_PRICING,
    globalPricingRules: GLOBAL_PRICING_RULES,
    faqs: FAQS,
    discountTiers: DISCOUNT_TIERS,
    jumboSurcharges: JUMBO_SURCHARGES,
    orderRules: {
      minimumCustomPerColorPcs: 12,
      stockMinimumPcs: 1,
      minimumPerColorNote:
        'Minimum 12 pcs per warna untuk produksi/ongkos proses; ukuran boleh dicampur dalam satu warna. Pembelian stok boleh mulai 1 pcs sesuai ketersediaan.',
      estimatedWorkDaysNote:
        'Pesanan 12 pcs sekitar dua minggu sejak pesanan disepakati; jadwal final dikonfirmasi tim konveksi.'
    }
  };
}

function buildWhatsAppOrderMessage(
  order,
  brandName = getKonveksiConfig().brandName
) {
  const lines = [
    `Halo Admin *${brandName}*, saya ingin melakukan pemesanan konveksi dengan detail berikut:`,
    ''
  ];

  if (order.orderCode) {
    lines.push(`*No. Referensi Order:* ${order.orderCode}`);
  }
  lines.push(`*Nama Pemesan:* ${order.customerName || '-'}`);
  if (order.organization) {
    lines.push(`*Instansi / Komunitas:* ${order.organization}`);
  }
  lines.push(`*No. WhatsApp:* ${order.customerWhatsapp || '-'}`);
  lines.push('');
  lines.push('*SPESIFIKASI PESANAN*');
  lines.push(`• Produk: ${order.productName || '-'}`);
  if (order.fabricName) {
    lines.push(`• Bahan Kain: ${order.fabricName}`);
  }
  if (order.color) {
    lines.push(`• Warna Kain: ${order.color}`);
  }
  lines.push(`• Jumlah Total: ${order.quantity || 0} pcs`);
  if (order.sizeBreakdownText) {
    lines.push(`• Rincian Ukuran: ${order.sizeBreakdownText}`);
  }
  if (order.printMethod) {
    lines.push(`• Sablon / Bordir: ${order.printMethod}`);
  }
  if (order.designNotes) {
    lines.push(`• Detail Desain & Posisi: ${order.designNotes}`);
  }

  if (order.estimatedTotal && order.estimatedTotal > 0) {
    lines.push('');
    lines.push('*ESTIMASI BIAYA*');
    lines.push(`• Estimasi Total: ${formatRupiah(order.estimatedTotal)}`);
    if (order.estimatedDp && order.estimatedDp > 0) {
      lines.push(`• Estimasi DP (50%): ${formatRupiah(order.estimatedDp)}`);
    }
    if (order.estimatedDays) {
      lines.push(`• Estimasi Pengerjaan: ${order.estimatedDays}`);
    }
  }

  lines.push('');
  lines.push('*PENGIRIMAN & CATATAN*');
  if (order.deadlineDate) {
    lines.push(`• Target Deadline: ${order.deadlineDate}`);
  }
  lines.push(`• Alamat Pengiriman: ${order.shippingAddress || '-'}`);
  if (order.notes) {
    lines.push(`• Catatan Tambahan: ${order.notes}`);
  }
  lines.push('');
  lines.push(
    'Mohon dibantu konfirmasi ketersediaan bahan, mockup desain, dan invoice DP-nya. Terima kasih!'
  );

  return lines.join('\n');
}

function buildWhatsAppUrl(message, adminWhatsapp) {
  const number = normalizeWhatsappNumber(
    adminWhatsapp || getKonveksiConfig().whatsappNumber
  );
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

module.exports = {
  KONVEKSI_FABRICS,
  PRINT_METHODS,
  KONVEKSI_PRODUCTS,
  DISCOUNT_TIERS,
  JUMBO_SURCHARGES,
  EXTRA_DESIGN_POINT_PRICE,
  ZIPPER_SURCHARGE,
  EXTRA_POCKET_OR_REFLECTOR_SURCHARGE,
  EMBROIDERY_PRICING,
  GLOBAL_PRICING_RULES,
  FAQS,
  normalizeWhatsappNumber,
  getKonveksiConfig,
  formatRupiah,
  getDiscountTier,
  formatSizeBreakdown,
  calculateKonveksiQuote,
  getCatalogOverview,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl
};
