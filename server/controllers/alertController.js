import { body } from 'express-validator';
import Alert from '../models/Alert.js';
import Service from '../models/Service.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

export const createAlertValidation = [
  body('title').trim().isLength({ min: 2, max: 150 }).withMessage('Title must be 2-150 characters'),
  body('description').optional().isLength({ max: 1000 }),
  body('source').optional().isLength({ max: 100 }),
  body('severity').optional().isIn(['critical', 'high', 'medium', 'low']).withMessage('Invalid severity'),
  body('service').notEmpty().withMessage('Service is required').isMongoId().withMessage('Invalid service id'),
  body('deduplicationKey').optional().isLength({ max: 200 }),
];

export const updateAlertStatusValidation = [
  body('status').isIn(['new', 'acknowledged', 'resolved']).withMessage('Invalid status'),
];

export const createAlert = asyncHandler(async (req, res) => {
  const { title, description, source, severity, service, deduplicationKey } = req.body;

  const svc = await Service.findById(service);
  if (!svc) throw new ApiError(404, 'Service not found');

  // Deduplication: if an open/acknowledged alert exists for same service+dedup key, return it
  if (deduplicationKey) {
    const existing = await Alert.findOne({
      service,
      deduplicationKey,
      status: { $in: ['new', 'acknowledged'] },
    }).populate('service', 'name environment status');
    if (existing) {
      return sendSuccess(res, 200, 'Duplicate alert detected; existing alert returned', {
        alert: existing,
        deduplicated: true,
      });
    }
  }

  const alert = await Alert.create({
    title,
    description,
    source,
    severity,
    service,
    deduplicationKey: deduplicationKey || '',
  });
  const populated = await alert.populate('service', 'name environment status');
  return sendSuccess(res, 201, 'Alert created', { alert: populated, deduplicated: false });
});

export const getAlerts = asyncHandler(async (req, res) => {
  const { severity, status, service, search } = req.query;
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (service) filter.service = service;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { source: { $regex: search, $options: 'i' } },
    ];
  }

  const alerts = await Alert.find(filter)
    .populate('service', 'name environment status')
    .sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Alerts fetched', { alerts, count: alerts.length });
});

export const getAlertById = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id).populate('service', 'name environment status');
  if (!alert) throw new ApiError(404, 'Alert not found');
  return sendSuccess(res, 200, 'Alert fetched', { alert });
});

export const updateAlertStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const alert = await Alert.findById(req.params.id);
  if (!alert) throw new ApiError(404, 'Alert not found');

  const validTransitions = {
    new: ['acknowledged', 'resolved'],
    acknowledged: ['resolved'],
    resolved: [],
  };
  if (alert.status === status) {
    return sendSuccess(res, 200, 'Alert already in requested status', { alert });
  }
  if (!validTransitions[alert.status].includes(status)) {
    throw new ApiError(400, `Cannot transition alert from ${alert.status} to ${status}`);
  }

  alert.status = status;
  await alert.save();
  const populated = await alert.populate('service', 'name environment status');
  return sendSuccess(res, 200, 'Alert status updated', { alert: populated });
});
