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
  notes: Joi.string().trim().max(500).allow('', null).default('Tidak ada catatan tambahan')
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required().messages({
    'string.empty': 'Pesan tidak boleh kosong',
    'string.max': 'Pesan maksimal 500 karakter',
    'any.required': 'Pesan wajib diisi'
  }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().required()
      })
    )
    .max(5)
    .default([])
})
  .required()
  .messages({
    'any.required': 'Request body JSON wajib dikirim'
  });

module.exports = { estimateSchema, chatSchema };