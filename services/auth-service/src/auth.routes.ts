import {
  factoryRouter,
  Route,
  body,
  Role,
  ZLogin,
  ZVerifyOtp,
  ZUserRegister
} from 'shared-common';
import authService from './auth.service.js';

const router = factoryRouter();

// POST /api/auth/login
router.Public().post('/login', body(ZLogin), async (req, res, next) => {
  try {
    const result = await authService.login(req.body.email);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/verify
router.Public().post('/verify', body(ZVerifyOtp), async (req, res, next) => {
  try {
    const result = await authService.verifyOtp(req.body.email, req.body.otp);
    
    res.cookie('authCookie', result.clientToken, {
      httpOnly: true,
      secure: false, // development localhost
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    });

    res.json({
      success: true,
      message: 'Logged in successfully.',
      data: result.user
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register
router.post('/register', [Role.ADMIN], body(ZUserRegister), async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body.email, req.body.name, req.body.role);
    res.status(201).json({
      success: true,
      message: 'Account registered and invitation email triggered.',
      data: result
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/users
router.get('/users', [Role.ADMIN], async (req, res, next) => {
  try {
    const result = await authService.getAllUsers();
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await authService.getMe(userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await authService.updateProfile(userId, req.body);
    res.json({ success: true, message: 'Profile updated successfully.', data: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/profile/documents
router.get('/profile/documents', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await authService.getProfileDocuments(userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/profile/documents
router.post('/profile/documents', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const { fileName, fileUrl, fileType } = req.body;
    if (!fileName || !fileUrl || !fileType) {
      return res.status(400).json({ success: false, message: 'Missing file details.' });
    }
    const result = await authService.createProfileDocument(userId, { fileName, fileUrl, fileType });
    res.status(201).json({ success: true, message: 'Profile document saved successfully.', data: result });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/profile/documents/:docId
router.delete('/profile/documents/:docId', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const result = await authService.deleteProfileDocument(req.params.docId, userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default new Route('/api/auth', router.newRouter);
