import cron from 'node-cron';
import Complaint from '../models/Complaint.js';
import { sendEscalationEmail } from './emailService.js';

/**
 * Escalation Engine — runs every 30 minutes.
 * Finds SLA-breached complaints, marks them Escalated,
 * and fires email alerts to the City Commissioner.
 */
export const startEscalationEngine = () => {
  cron.schedule('*/30 * * * *', async () => {
    try {
      const now = new Date();

      const overdueComplaints = await Complaint.find({
        slaDeadline: { $lt: now },
        isEscalated: false,
        status: { $nin: ['Resolved', 'Closed'] },
      });

      if (overdueComplaints.length === 0) return;

      console.log(`[Escalation Engine] Found ${overdueComplaints.length} overdue complaint(s). Escalating...`);

      for (const c of overdueComplaints) {
        c.isEscalated = true;
        c.escalatedAt = now;
        c.status = 'Escalated';
        c.escalationReason = `SLA breached. Deadline: ${c.slaDeadline.toISOString()}. Severity: ${c.aiSeverity}.`;
        await c.save();

        // 📧 Fire email to City Commissioner
        await sendEscalationEmail(c);
      }

      console.log(`[Escalation Engine] ✅ Escalated ${overdueComplaints.length} complaint(s).`);
    } catch (error) {
      console.error('[Escalation Engine] Error:', error.message);
    }
  });

  console.log('[Escalation Engine] ✅ Started — checking every 30 minutes.');
};