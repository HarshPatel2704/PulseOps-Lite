import { body } from 'express-validator';
import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import Alert from '../models/Alert.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

const VALID_TRANSITIONS = {
  open: ['acknowledged', 'resolved'],
  acknowledged: ['resolved'],
  resolved: [],
};

export const createIncidentValidation = [
  body('title').trim().isLength({ min: 2, max: 150 }).withMessage('Title must be 2-150 characters'),
  body('description').optional().isLength({ max: 2000 }),
  body('severity').optional().isIn(['critical', 'high', 'medium', 'low']).withMessage('Invalid severity'),
  body('service').notEmpty().withMessage('Service is required').isMongoId().withMessage('Invalid service id'),
  body('alert').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid alert id'),
  body('assignedTo').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid assignee id'),
];

export const assignValidation = [
  body('assignedTo').notEmpty().withMessage('assignedTo is required').isMongoId().withMessage('Invalid user id'),
];

export const statusValidation = [
  body('note').optional().isLength({ max: 1000 }),
];

export const resolveValidation = [
  body('resolutionNote').optional().isLength({ max: 1000 }),
];

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, service, alert, assignedTo } = req.body;

  const svc = await Service.findById(service);
  if (!svc) throw new ApiError(404, 'Service not found');

  let alertDoc = null;
  if (alert) {
    alertDoc = await Alert.findById(alert);
    if (!alertDoc) throw new ApiError(404, 'Alert not found');
    if (String(alertDoc.service) !== String(service)) {
      throw new ApiError(400, 'Alert does not belong to the specified service');
    }
  }

  let assignee = null;
  if (assignedTo) {
    assignee = await User.findById(assignedTo);
    if (!assignee) throw new ApiError(404, 'Assigned user not found');
  }

  const incident = await Incident.create({
    title,
    description,
    severity,
    service,
    alert: alert || null,
    assignedTo: assignedTo || null,
    createdBy: req.user._id,
    activityHistory: [
      {
        action: 'created',
        note: `Incident created${assignee ? ` and assigned to ${assignee.name}` : ''}`,
        by: req.user._id,
      },
    ],
  });

  // If created from an alert, mark alert acknowledged to reflect triage
  if (alertDoc && alertDoc.status === 'new') {
    alertDoc.status = 'acknowledged';
    await alertDoc.save();
  }

  const populated = await Incident.findById(incident._id)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('activityHistory.by', 'name email');

  return sendSuccess(res, 201, 'Incident created', { incident: populated });
});

export const getIncidents = asyncHandler(async (req, res) => {
  const { severity, status, service, assignedTo, search } = req.query;
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (service) filter.service = service;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const incidents = await Incident.find(filter)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Incidents fetched', { incidents, count: incidents.length });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('activityHistory.by', 'name email');
  if (!incident) throw new ApiError(404, 'Incident not found');
  return sendSuccess(res, 200, 'Incident fetched', { incident });
});

export const assignIncident = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, 'Incident not found');
  if (incident.status === 'resolved') {
    throw new ApiError(400, 'Cannot assign a resolved incident');
  }

  const assignee = await User.findById(assignedTo);
  if (!assignee) throw new ApiError(404, 'Assigned user not found');

  incident.assignedTo = assignee._id;
  incident.activityHistory.push({
    action: 'assigned',
    note: `Assigned to ${assignee.name}`,
    by: req.user._id,
  });
  await incident.save();

  const populated = await Incident.findById(incident._id)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('activityHistory.by', 'name email');

  return sendSuccess(res, 200, 'Incident assigned', { incident: populated });
});

const transitionIncident = async (incident, nextStatus, userId, note) => {
  if (incident.status === nextStatus) {
    throw new ApiError(400, `Incident is already ${nextStatus}`);
  }
  const allowed = VALID_TRANSITIONS[incident.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(400, `Cannot transition incident from ${incident.status} to ${nextStatus}`);
  }
  incident.status = nextStatus;
  incident.activityHistory.push({
    action: nextStatus,
    note: note || `Status changed to ${nextStatus}`,
    by: userId,
  });
  if (nextStatus === 'resolved') {
    incident.resolvedAt = new Date();
  }
  await incident.save();
};

export const acknowledgeIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, 'Incident not found');

  await transitionIncident(incident, 'acknowledged', req.user._id, req.body.note);

  const populated = await Incident.findById(incident._id)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('activityHistory.by', 'name email');

  return sendSuccess(res, 200, 'Incident acknowledged', { incident: populated });
});

export const resolveIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, 'Incident not found');

  const note = req.body.resolutionNote || req.body.note || 'Incident resolved';
  await transitionIncident(incident, 'resolved', req.user._id, note);
  if (req.body.resolutionNote) {
    incident.resolutionNote = req.body.resolutionNote;
    await incident.save();
  }

  // If linked alert is not resolved, resolve it as part of closure
  if (incident.alert) {
    const alert = await Alert.findById(incident.alert);
    if (alert && alert.status !== 'resolved') {
      alert.status = 'resolved';
      await alert.save();
    }
  }

  const populated = await Incident.findById(incident._id)
    .populate('service', 'name environment status')
    .populate('alert', 'title severity status source')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('activityHistory.by', 'name email');

  return sendSuccess(res, 200, 'Incident resolved', { incident: populated });
});
