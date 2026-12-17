import { Joi } from '@dashboard/lib/validation'

export const loginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .email({ tlds: { allow: false } })
    .required()
    .messages({
      'string.empty': 'Email wajib diisi.',
      'string.email': 'Format email tidak valid.',
      'any.required': 'Email wajib diisi.',
    }),
  password: Joi.string()
    .min(6)
    .max(128)
    .required()
    .messages({
      'string.empty': 'Kata sandi wajib diisi.',
      'string.min': 'Kata sandi minimal 6 karakter.',
      'string.max': 'Kata sandi maksimal 128 karakter.',
      'any.required': 'Kata sandi wajib diisi.',
    }),
})
