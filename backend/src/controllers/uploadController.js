const { uploadImageDataUrl } = require('../services/storage/cloudinaryService');
const { uploadImageSchema } = require('../validators/requestValidator');

const uploadImage = async (req, res, next) => {
  const { error, value } = uploadImageSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi gambar gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const result = await uploadImageDataUrl(value.image, {
      folder: value.folder || undefined
    });

    return res.status(201).json({
      status: 'success',
      data: result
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

module.exports = { uploadImage };
