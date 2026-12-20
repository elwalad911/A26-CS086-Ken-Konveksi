const Joi = require('joi');

const estimateSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Nama pemesan wajib diisi',
    'any.required': 'Nama pemesan wajib diisi'
  }),
  organization_name: Joi.string().trim().max(120).allow('', null).default('-'),
  product_slug: Joi.string().trim().required().messages({
    'string.empty': 'Kategori/produk wajib dipilih',
    'any.required': 'Kategori/produk wajib dipilih'
  }),
  fabric_code: Joi.string().trim().required().messages({
    'string.empty': 'Pilihan bahan kain wajib dipilih',
    'any.required': 'Pilihan bahan kain wajib dipilih'
  }),
  quantity: Joi.number().integer().min(1).max(50000).required().messages({
    'number.base': 'Jumlah pesanan harus berupa angka',
    'number.min': 'Jumlah pesanan minimal 1 pcs',
    'any.required': 'Jumlah pesanan wajib diisi'
  }),
  color: Joi.string().trim().max(100).allow('', null),
  color_count: Joi.number().integer().min(1).max(100),
  color_breakdown: Joi.object()
    .pattern(
      Joi.string().trim().min(1).max(60),
      Joi.number().integer().min(0).max(50000)
    )
    .allow(null),
  service_type: Joi.string()
    .trim()
    .lowercase()
    .valid('produksi', 'stok', 'ongkos_proses'),
  material_provider: Joi.string()
    .trim()
    .lowercase()
    .valid('konveksi', 'pelanggan', 'tidak_tercatat'),
  use_embroidery: Joi.boolean(),
  embroidery_design_count: Joi.number().integer().min(0).max(100),
  size_breakdown: Joi.object({
    S: Joi.number().integer().min(0).max(50000),
    M: Joi.number().integer().min(0).max(50000),
    L: Joi.number().integer().min(0).max(50000),
    XL: Joi.number().integer().min(0).max(50000),
    XXL: Joi.number().integer().min(0).max(50000),
    '3XL': Joi.number().integer().min(0).max(50000),
    '4XL': Joi.number().integer().min(0).max(50000)
  }).allow(null),
  notes: Joi.string().trim().max(500).allow('', null).default('Tidak ada catatan tambahan')
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const uiMessagePartSchema = Joi.object({
  type: Joi.string().required()
}).unknown(true);

const chatMessageItemSchema = Joi.object({
  id: Joi.string().optional(),
  role: Joi.string().valid('user', 'assistant', 'system').required(),
  parts: Joi.array().items(uiMessagePartSchema).min(1),
  content: Joi.string().allow(''),
  metadata: Joi.object().unknown(true).optional()
})
  .or('parts', 'content')
  .unknown(true);

const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(2000).messages({
    'string.empty': 'Pesan tidak boleh kosong',
    'string.min': 'Pesan tidak boleh kosong',
    'string.max': 'Pesan maksimal 2000 karakter'
  }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().required()
      })
    )
    .max(20)
    .default([]),
  messages: Joi.array().items(chatMessageItemSchema).min(1).messages({
    'array.min': 'Field `messages` harus berupa array yang tidak kosong'
  }),
  orderDraft: Joi.object().unknown(true).optional(),
  memoryState: Joi.object().unknown(true).allow(null).optional(),
  session_id: Joi.string().trim().max(120).optional(),
  id: Joi.string().optional(),
  trigger: Joi.string().optional(),
  messageId: Joi.string().optional(),
  stream: Joi.boolean().optional()
})
  .or('message', 'messages')
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim',
    'object.missing': 'Request harus menyertakan field `message` atau `messages`'
  });

const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .email({ tlds: { allow: false } })
    .required()
    .messages({
      'string.empty': 'Email wajib diisi',
      'string.email': 'Format email tidak valid',
      'any.required': 'Email wajib diisi'
    }),
  password: Joi.string().min(6).max(128).required().messages({
    'string.empty': 'Kata sandi wajib diisi',
    'string.min': 'Kata sandi minimal 6 karakter',
    'string.max': 'Kata sandi maksimal 128 karakter',
    'any.required': 'Kata sandi wajib diisi'
  })
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const baseProductFields = {
  product_code: Joi.string().trim().uppercase().pattern(/^PR\d{3}$/).max(20).messages({
    'string.pattern.base': 'Kode produk harus berformat PR001–PR999'
  }),
  model: Joi.string().trim().max(120).allow('', null),
  drive_file_id: Joi.string().trim().max(200).allow('', null),
  name: Joi.string().trim().min(2).max(150).messages({
    'string.empty': 'Nama produk wajib diisi',
    'string.min': 'Nama produk minimal 2 karakter',
    'string.max': 'Nama produk maksimal 150 karakter',
    'any.required': 'Nama produk wajib diisi'
  }),
  slug: Joi.string().trim().lowercase().pattern(SLUG_PATTERN).max(180).messages({
    'string.empty': 'Slug produk wajib diisi',
    'string.pattern.base': 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-)',
    'string.max': 'Slug maksimal 180 karakter',
    'any.required': 'Slug produk wajib diisi'
  }),
  category: Joi.string().trim().lowercase().min(1).max(120).messages({
    'string.empty': 'Kategori wajib dipilih',
    'any.required': 'Kategori wajib dipilih'
  }),
  description: Joi.string().trim().max(2000).allow('', null),
  min_order: Joi.number().integer().min(1).max(10000).messages({
    'number.base': 'MOQ harus berupa angka',
    'number.min': 'MOQ minimal 1 pcs'
  }),
  is_featured: Joi.boolean(),
  is_active: Joi.boolean(),
  supports_long_sleeve: Joi.boolean(),
  long_sleeve_surcharge: Joi.number().integer().min(0).max(10000000),
  supports_zipper: Joi.boolean(),
  estimated_days_min: Joi.number().integer().min(1).max(365),
  estimated_days_max: Joi.number().integer().min(1).max(365),
  default_print_method: Joi.string().trim().min(1).max(40),
  highlights: Joi.array().items(Joi.string().trim().max(300)).max(20),
  aliases: Joi.array().items(Joi.string().trim().lowercase().max(180)).max(20),
  compatible_fabrics: Joi.array().items(Joi.string().trim().lowercase().min(1).max(60)).min(1).messages({
    'array.min': 'Pilih minimal 1 bahan yang tersedia',
    'any.required': 'Bahan yang tersedia wajib diisi'
  }),
  fabric_prices: Joi.object().pattern(
    Joi.string().trim().lowercase().min(1).max(60),
    Joi.number().positive().max(100000000)
  ).messages({
    'number.positive': 'Harga bahan harus lebih dari 0'
  }),
  image_url: Joi.string().trim().max(1000).allow('', null),
  gallery: Joi.array().items(Joi.string().trim().min(1).max(1000)).max(10)
};

const createProductSchema = Joi.object({
  ...baseProductFields,
  name: baseProductFields.name.required(),
  slug: baseProductFields.slug.required(),
  category: baseProductFields.category.required(),
  description: baseProductFields.description.default(''),
  min_order: baseProductFields.min_order.default(12),
  is_featured: baseProductFields.is_featured.default(false),
  is_active: baseProductFields.is_active.default(true),
  supports_long_sleeve: baseProductFields.supports_long_sleeve.default(false),
  long_sleeve_surcharge: baseProductFields.long_sleeve_surcharge.default(0),
  supports_zipper: baseProductFields.supports_zipper.default(false),
  estimated_days_min: baseProductFields.estimated_days_min.default(7),
  estimated_days_max: baseProductFields.estimated_days_max.default(14),
  default_print_method: baseProductFields.default_print_method.default('polos'),
  highlights: baseProductFields.highlights.default([]),
  aliases: baseProductFields.aliases.default([]),
  compatible_fabrics: baseProductFields.compatible_fabrics.required(),
  fabric_prices: baseProductFields.fabric_prices.required(),
  image_url: baseProductFields.image_url.default(''),
  gallery: baseProductFields.gallery.default([])
})
  .custom((value, helpers) => {
    if (value.estimated_days_max < value.estimated_days_min) {
      return helpers.message('Lama pengerjaan maksimum harus >= minimum');
    }
    for (const code of value.compatible_fabrics) {
      const price = Number(value.fabric_prices?.[code]);
      if (!Number.isFinite(price) || price <= 0) {
        return helpers.message(`Harga untuk bahan "${code}" wajib diisi dan lebih dari 0`);
      }
    }
    return value;
  })
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const updateProductSchema = Joi.object(baseProductFields)
  .min(1)
  .custom((value, helpers) => {
    if (
      value.estimated_days_min !== undefined &&
      value.estimated_days_max !== undefined &&
      value.estimated_days_max < value.estimated_days_min
    ) {
      return helpers.message('Lama pengerjaan maksimum harus >= minimum');
    }
    if (value.compatible_fabrics && value.fabric_prices) {
      for (const code of value.compatible_fabrics) {
        const price = Number(value.fabric_prices?.[code]);
        if (!Number.isFinite(price) || price <= 0) {
          return helpers.message(`Harga untuk bahan "${code}" wajib diisi dan lebih dari 0`);
        }
      }
    }
    return value;
  })
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim',
    'object.min': 'Minimal satu field harus diubah'
  });

const ORDER_STATUSES = ['menunggu', 'diproses', 'dikirim', 'selesai', 'dibatalkan'];

const baseOrderNoteFields = {
  customer_name: Joi.string().trim().min(2).max(150).messages({
    'string.empty': 'Nama pemesan wajib diisi',
    'string.min': 'Nama pemesan minimal 2 karakter',
    'any.required': 'Nama pemesan wajib diisi'
  }),
  organization_name: Joi.string().trim().max(150).allow('', null),
  phone: Joi.string().trim().min(6).max(40).messages({
    'string.empty': 'Nomor WhatsApp wajib diisi',
    'string.min': 'Nomor WhatsApp minimal 6 karakter',
    'any.required': 'Nomor WhatsApp wajib diisi'
  }),
  product_slug: Joi.string().trim().min(1).max(180).messages({
    'string.empty': 'Produk wajib dipilih',
    'any.required': 'Produk wajib dipilih'
  }),
  product_name: Joi.string().trim().min(1).max(150).messages({
    'string.empty': 'Nama produk wajib diisi',
    'any.required': 'Nama produk wajib diisi'
  }),
  fabric_code: Joi.string().trim().min(1).max(60).messages({
    'string.empty': 'Bahan wajib dipilih',
    'any.required': 'Bahan wajib dipilih'
  }),
  fabric_name: Joi.string().trim().min(1).max(120).messages({
    'string.empty': 'Nama bahan wajib diisi',
    'any.required': 'Nama bahan wajib diisi'
  }),
  qty: Joi.number().integer().min(1).max(50000).messages({
    'number.base': 'Jumlah pesanan harus berupa angka',
    'number.min': 'Jumlah pesanan minimal 1 pcs',
    'any.required': 'Jumlah pesanan wajib diisi'
  }),
  sizes: Joi.string().trim().max(500).allow('', null),
  note: Joi.string().trim().max(2000).allow('', null),
  total: Joi.number().min(0).max(100000000000),
  dp: Joi.number().min(0).max(100000000000),
  quote_source: Joi.string().valid('server', 'lokal', 'manual'),
  formatted_message: Joi.string().allow('', null).max(10000),
  status: Joi.string().valid(...ORDER_STATUSES)
};

const createOrderNoteSchema = Joi.object({
  ...baseOrderNoteFields,
  order_code: Joi.string().trim().max(32).optional(),
  customer_name: baseOrderNoteFields.customer_name.required(),
  organization_name: baseOrderNoteFields.organization_name.default(''),
  phone: baseOrderNoteFields.phone.required(),
  product_slug: baseOrderNoteFields.product_slug.required(),
  product_name: baseOrderNoteFields.product_name.required(),
  fabric_code: baseOrderNoteFields.fabric_code.required(),
  fabric_name: baseOrderNoteFields.fabric_name.required(),
  qty: baseOrderNoteFields.qty.required(),
  sizes: baseOrderNoteFields.sizes.default(''),
  note: baseOrderNoteFields.note.default(''),
  total: baseOrderNoteFields.total.default(0),
  dp: baseOrderNoteFields.dp.default(0),
  quote_source: baseOrderNoteFields.quote_source.default('server'),
  formatted_message: baseOrderNoteFields.formatted_message.default(''),
  status: baseOrderNoteFields.status.default('menunggu')
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const updateOrderNoteSchema = Joi.object(baseOrderNoteFields)
  .min(1)
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim',
    'object.min': 'Minimal satu field harus diubah'
  });

const basePortfolioFields = {
  title: Joi.string().trim().min(2).max(200).messages({
    'string.empty': 'Judul portofolio wajib diisi',
    'string.min': 'Judul portofolio minimal 2 karakter',
    'string.max': 'Judul portofolio maksimal 200 karakter',
    'any.required': 'Judul portofolio wajib diisi'
  }),
  slug: Joi.string().trim().lowercase().pattern(SLUG_PATTERN).max(180).messages({
    'string.empty': 'Slug portofolio wajib diisi',
    'string.pattern.base': 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-)',
    'string.max': 'Slug maksimal 180 karakter'
  }),
  category: Joi.string().trim().min(1).max(100).messages({
    'string.empty': 'Kategori wajib dipilih',
    'any.required': 'Kategori wajib dipilih'
  }),
  client_name: Joi.string().trim().max(150).allow('', null),
  description: Joi.string().trim().max(3000).allow('', null),
  quantity_pcs: Joi.number().integer().min(1).max(1000000).allow(null).messages({
    'number.base': 'Jumlah pcs harus berupa angka',
    'number.integer': 'Jumlah pcs harus berupa bilangan bulat',
    'number.min': 'Jumlah pcs minimal 1'
  }),
  material_name: Joi.string().trim().max(150).allow('', null),
  image_url: Joi.string().trim().max(1000).allow('', null),
  is_published: Joi.boolean(),
  sort_order: Joi.number().integer().min(-1000000).max(1000000).messages({
    'number.base': 'Urutan harus berupa angka',
    'number.integer': 'Urutan harus berupa bilangan bulat'
  })
};

const createPortfolioSchema = Joi.object({
  ...basePortfolioFields,
  title: basePortfolioFields.title.required(),
  category: basePortfolioFields.category.required(),
  client_name: basePortfolioFields.client_name.default(''),
  description: basePortfolioFields.description.default(''),
  quantity_pcs: basePortfolioFields.quantity_pcs.default(null),
  material_name: basePortfolioFields.material_name.default(''),
  image_url: basePortfolioFields.image_url.default(''),
  is_published: basePortfolioFields.is_published.default(true),
  sort_order: basePortfolioFields.sort_order.default(0)
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const updatePortfolioSchema = Joi.object(basePortfolioFields)
  .min(1)
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim',
    'object.min': 'Minimal satu field harus diubah'
  });

const uploadImageSchema = Joi.object({
  image: Joi.string().trim().min(20).required().messages({
    'string.empty': 'Data gambar wajib dikirim',
    'any.required': 'Data gambar wajib dikirim'
  }),
  folder: Joi.string().trim().max(120).pattern(/^[a-zA-Z0-9/_-]+$/).allow('', null)
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

module.exports = {
  estimateSchema,
  chatSchema,
  loginSchema,
  createProductSchema,
  updateProductSchema,
  createOrderNoteSchema,
  updateOrderNoteSchema,
  createPortfolioSchema,
  updatePortfolioSchema,
  uploadImageSchema
};