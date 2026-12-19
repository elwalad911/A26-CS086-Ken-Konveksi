const {
  SESSION_TTL_SECONDS,
  authenticateUser
} = require('../services/auth/authService');
const { loginSchema } = require('../validators/requestValidator');

const AUTH_COOKIE_NAME = 'ken_dashboard_token';

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000
  };
}

const login = async (req, res, next) => {
  const { error, value } = loginSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const result = await authenticateUser(value);
    res.cookie(AUTH_COOKIE_NAME, result.token, getCookieOptions());
    return res.status(200).json({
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

const logout = (req, res) => {
  const { maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  return res.status(200).json({
    status: 'success',
    message: 'Berhasil keluar'
  });
};

const me = (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      status: 'error',
      message: 'Sesi tidak valid atau sudah berakhir.'
    });
  }

  return res.status(200).json({
    status: 'success',
    data: {
      user: {
        id: req.user.id ?? null,
        email: req.user.email ?? null,
        name: req.user.name ?? 'Admin',
        role: req.user.role ?? 'admin'
      }
    }
  });
};

module.exports = { AUTH_COOKIE_NAME, login, logout, me };
