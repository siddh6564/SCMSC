import express from 'express';
import { protectRoute } from '../middleware/auth.js';
import {
  // OTP login
  requestOTP, verifyOTP, logoutHandler,
  // Handler dashboard (session auth)
  verifyHandlerSession, getMyComplaints, getMyPerformance, submitProofAuthenticated,
  // Admin CRUD
  addHandler, registerHandler, getAllHandlers, updateHandler, deleteHandler,
  // Legacy token-based proof
  getComplaintByToken, submitProof,
} from '../controllers/handlerController.js';

const handlerRouter = express.Router();

// ── Public: OTP Login ─────────────────────────────────────────
handlerRouter.post('/request-otp', requestOTP);
handlerRouter.post('/verify-otp',  verifyOTP);

// ── Handler dashboard (session token in header) ───────────────
handlerRouter.get('/my-complaints',              verifyHandlerSession, getMyComplaints);
handlerRouter.get('/my-performance',             verifyHandlerSession, getMyPerformance);
handlerRouter.post('/submit-proof/:complaintId', verifyHandlerSession, submitProofAuthenticated);
handlerRouter.post('/logout',                    verifyHandlerSession, logoutHandler);

// ── Public: self-registration ─────────────────────────────────
handlerRouter.post('/register', registerHandler);

// ── Legacy: token-based proof (from old email links) ──────────
handlerRouter.get('/proof/:token',  getComplaintByToken);
handlerRouter.post('/proof/:token', submitProof);

// ── Admin protected ───────────────────────────────────────────
handlerRouter.post('/',    protectRoute, addHandler);
handlerRouter.get('/',     protectRoute, getAllHandlers);
handlerRouter.put('/:id',  protectRoute, updateHandler);
handlerRouter.delete('/:id', protectRoute, deleteHandler);

export default handlerRouter;