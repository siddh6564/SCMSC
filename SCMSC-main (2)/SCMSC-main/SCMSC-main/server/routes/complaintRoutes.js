import express from 'express';
import { protectRoute } from '../middleware/auth.js';
import {
  createComplaint, getAllComplaints, getMyComplaints,
  getComplaintById, updateComplaintStatus, manualAssignHandler,
  getHeatmapData, getDashboardStats,
} from '../controllers/complaintController.js';

const complaintRouter = express.Router();

complaintRouter.post('/create',         protectRoute, createComplaint);
complaintRouter.get('/mine',            protectRoute, getMyComplaints);
complaintRouter.get('/all',             protectRoute, getAllComplaints);
complaintRouter.get('/heatmap',         protectRoute, getHeatmapData);
complaintRouter.get('/stats',           protectRoute, getDashboardStats);
complaintRouter.get('/:id',             protectRoute, getComplaintById);
complaintRouter.put('/:id/status',      protectRoute, updateComplaintStatus);
complaintRouter.put('/:id/assign',      protectRoute, manualAssignHandler);

export default complaintRouter;