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
      name: product.name,
      category: product.category,
      moq: product.moq,
      estimatedWorkDays: `${product.estimatedDaysMin}–${product.estimatedDaysMax} hari kerja`,
      supportsLongSleeve: product.supportsLongSleeve,
      supportsZipper: product.supportsZipper,
      fabrics: product.compatibleFabrics.map((fabricId) => ({
        id: fabricId,
        name: KONVEKSI_FABRICS[fabricId].name,
        gsm: KONVEKSI_FABRICS[fabricId].gsm,
        basePrice: product.fabricPrices[fabricId]
      })),
      highlights: product.highlights
    })),
    fabrics: Object.values(KONVEKSI_FABRICS),
    printMethods: Object.values(PRINT_METHODS),
    discountTiers: DISCOUNT_TIERS,
    jumboSurcharges: JUMBO_SURCHARGES,
    sizeChartSummary: {
      kaosPolo:
        'S (47x67), M (50x70), L (53x73), XL (56x75), XXL (59x77), 3XL (62x80), 4XL (65x82) cm',
      kemejaPdhPdl:
        'S (50x69), M (53x71), L (56x74), XL (59x76), XXL (62x78), 3XL (65x80) cm',
      hoodieJaket:
        'S (52x66), M (55x68), L (58x71), XL (61x73), XXL (64x76), 3XL (67x78) cm'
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
