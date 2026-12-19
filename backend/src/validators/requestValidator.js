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

module.exports = { estimateSchema, chatSchema, loginSchema };