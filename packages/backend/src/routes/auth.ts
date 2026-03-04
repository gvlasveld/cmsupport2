import { Router } from 'express';
import { registerSchema, loginSchema } from '@cmsupport2/shared';
import { registerOrganization, login } from '../services/auth.service.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error-handler.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR', {
        fields: parsed.error.issues.map((i) => i.message),
      } as Record<string, string[]>);
    }

    const result = await registerOrganization(parsed.data);

    // Create session
    req.session.userId = result.user.id;
    req.session.organizationId = result.user.organizationId;

    res.status(201).json({ success: true, data: result.user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR');
    }

    const result = await login(parsed.data.email, parsed.data.password);

    // Create session
    req.session.userId = result.user.id;
    req.session.organizationId = result.user.organizationId;

    res.json({ success: true, data: result.user });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true, data: { message: 'Logged out' } });
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});

export default router;
