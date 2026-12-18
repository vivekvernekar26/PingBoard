import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Website from '../models/Website.js';
import { AppError } from '../middleware/errorHandler.js';
import { signToken } from '../middleware/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_EMAIL = 'demo@pingboard.app';
const DEMO_PASSWORD = 'demo1234';
const DEMO_NAME = 'Demo User';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!trimmedName) {
      throw new AppError('Name is required.', 400);
    }
    if (trimmedName.length > 60) {
      throw new AppError('Name must be 60 characters or fewer.', 400);
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters.', 400);
    }

    const existing = await User.findOne({ email: trimmedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: trimmedName,
      email: trimmedEmail,
      passwordHash,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!EMAIL_RE.test(trimmedEmail) || typeof password !== 'string' || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const user = await User.findOne({ email: trimmedEmail });
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('_id name email');
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    res.json({ id: user._id, name: user.name, email: user.email });
  } catch (err) {
    next(err);
  }
}

export async function demoLogin(req, res, next) {
  try {
    let user = await User.findOne({ email: DEMO_EMAIL });
    if (!user) {
      const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
      user = await User.create({
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        passwordHash,
      });

      await Website.insertMany([
        {
          userId: user._id,
          name: 'Example Domain',
          url: 'https://example.com/',
          checkIntervalMinutes: 5,
          timeoutSeconds: 10,
        },
        {
          userId: user._id,
          name: 'GitHub Status',
          url: 'https://www.githubstatus.com/',
          checkIntervalMinutes: 5,
          timeoutSeconds: 10,
        },
      ]);
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
}
