import { body } from 'express-validator';
import Service from '../models/Service.js';
import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

export const createServiceValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('description').optional().isLength({ max: 500 }).withMessage('Description too long'),
  body('environment')
    .optional()
    .isIn(['development', 'staging', 'production'])
    .withMessage('Invalid environment'),
  body('status')
    .optional()
    .isIn(['operational', 'degraded', 'down'])
    .withMessage('Invalid status'),
  body('owner').optional().isLength({ max: 100 }).withMessage('Owner name too long'),
];

export const updateServiceValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('description').optional().isLength({ max: 500 }).withMessage('Description too long'),
  body('environment')
    .optional()
    .isIn(['development', 'staging', 'production'])
    .withMessage('Invalid environment'),
  body('status')
    .optional()
    .isIn(['operational', 'degraded', 'down'])
    .withMessage('Invalid status'),
  body('owner').optional().isLength({ max: 100 }).withMessage('Owner name too long'),
];

export const createService = asyncHandler(async (req, res) => {
  const { name, description, environment, status, owner } = req.body;
  const service = await Service.create({ name, description, environment, status, owner });
  return sendSuccess(res, 201, 'Service created', { service });
});

export const getServices = asyncHandler(async (req, res) => {
  const { environment, status, search } = req.query;
  const filter = {};
  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const services = await Service.find(filter).sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Services fetched', { services, count: services.length });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, 'Service not found');
  return sendSuccess(res, 200, 'Service fetched', { service });
});

export const updateService = asyncHandler(async (req, res) => {
  const allowed = ['name', 'description', 'environment', 'status', 'owner'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const service = await Service.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!service) throw new ApiError(404, 'Service not found');
  return sendSuccess(res, 200, 'Service updated', { service });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, 'Service not found');

  const incidentCount = await Incident.countDocuments({ service: service._id, status: { $ne: 'resolved' } });
  if (incidentCount > 0) {
    throw new ApiError(409, 'Cannot delete service with unresolved incidents');
  }

  await Alert.deleteMany({ service: service._id });
  await Incident.deleteMany({ service: service._id });
  await service.deleteOne();
  return sendSuccess(res, 200, 'Service deleted');
});
