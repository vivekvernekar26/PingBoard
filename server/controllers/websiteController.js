import mongoose from 'mongoose';
import Website from '../models/Website.js';
import Check from '../models/Check.js';
import { runCheck } from '../services/checker.js';
import { validateWebsiteInput } from '../utils/validateUrl.js';
import { AppError } from '../middleware/errorHandler.js';

function assertValidId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid website ID.', 400);
  }
}

export async function listWebsites(req, res, next) {
  try {
    const websites = await Website.find().sort({ createdAt: -1 });
    res.json(websites);
  } catch (err) {
    next(err);
  }
}

export async function createWebsite(req, res, next) {
  try {
    const validation = validateWebsiteInput(req.body || {});
    if (!validation.valid) {
      throw new AppError(validation.error, 400);
    }

    const website = await Website.create({
      name: validation.name,
      url: validation.url,
    });
    res.status(201).json(website);
  } catch (err) {
    next(err);
  }
}

export async function getWebsite(req, res, next) {
  try {
    assertValidId(req.params.id);
    const website = await Website.findById(req.params.id);
    if (!website) {
      throw new AppError('Website not found.', 404);
    }

    const [totalChecks, upChecks] = await Promise.all([
      Check.countDocuments({ websiteId: website._id }),
      Check.countDocuments({ websiteId: website._id, status: { $in: ['Up', 'Slow'] } }),
    ]);

    const uptimePercentage =
      totalChecks === 0 ? null : Number(((upChecks / totalChecks) * 100).toFixed(1));

    res.json({
      ...website.toObject(),
      uptimePercentage,
      totalChecks,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateWebsite(req, res, next) {
  try {
    assertValidId(req.params.id);
    const validation = validateWebsiteInput(req.body || {});
    if (!validation.valid) {
      throw new AppError(validation.error, 400);
    }

    const website = await Website.findById(req.params.id);
    if (!website) {
      throw new AppError('Website not found.', 404);
    }

    const urlChanged = website.url !== validation.url;
    website.name = validation.name;
    website.url = validation.url;

    if (urlChanged) {
      await Check.deleteMany({ websiteId: website._id });
      website.lastStatus = 'Pending';
      website.lastStatusCode = null;
      website.lastResponseTime = null;
      website.lastReason = null;
      website.lastCheckedAt = null;
    }

    await website.save();
    res.json(website);
  } catch (err) {
    next(err);
  }
}

export async function deleteWebsite(req, res, next) {
  try {
    assertValidId(req.params.id);
    const website = await Website.findById(req.params.id);
    if (!website) {
      throw new AppError('Website not found.', 404);
    }

    await Check.deleteMany({ websiteId: website._id });
    await website.deleteOne();
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function checkWebsiteNow(req, res, next) {
  try {
    assertValidId(req.params.id);
    const website = await Website.findById(req.params.id);
    if (!website) {
      throw new AppError('Website not found.', 404);
    }

    const updated = await runCheck(website);
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

export async function getWebsiteChecks(req, res, next) {
  try {
    assertValidId(req.params.id);
    const website = await Website.findById(req.params.id);
    if (!website) {
      throw new AppError('Website not found.', 404);
    }

    const checks = await Check.find({ websiteId: website._id })
      .sort({ checkedAt: -1 })
      .limit(50);

    res.json(checks);
  } catch (err) {
    next(err);
  }
}
