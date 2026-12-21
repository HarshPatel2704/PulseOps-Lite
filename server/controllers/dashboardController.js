import Incident from '../models/Incident.js';
import Alert from '../models/Alert.js';
import Service from '../models/Service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalIncidents,
    openIncidents,
    acknowledgedIncidents,
    resolvedIncidents,
    criticalIncidents,
    totalAlerts,
    totalServices,
    serviceStatusAgg,
    recentIncidents,
  ] = await Promise.all([
    Incident.countDocuments(),
    Incident.countDocuments({ status: 'open' }),
    Incident.countDocuments({ status: 'acknowledged' }),
    Incident.countDocuments({ status: 'resolved' }),
    Incident.countDocuments({ severity: 'critical', status: { $ne: 'resolved' } }),
    Alert.countDocuments(),
    Service.countDocuments(),
    Service.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.find()
      .populate('service', 'name environment status')
      .populate('assignedTo', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title severity status service assignedTo createdAt'),
  ]);

  const serviceHealth = { operational: 0, degraded: 0, down: 0 };
  for (const row of serviceStatusAgg) {
    if (serviceHealth[row._id] !== undefined) serviceHealth[row._id] = row.count;
  }

  return sendSuccess(res, 200, 'Dashboard stats fetched', {
    stats: {
      totalIncidents,
      openIncidents,
      acknowledgedIncidents,
      resolvedIncidents,
      criticalIncidents,
      totalAlerts,
      totalServices,
      serviceHealth,
      recentIncidents,
    },
  });
});
