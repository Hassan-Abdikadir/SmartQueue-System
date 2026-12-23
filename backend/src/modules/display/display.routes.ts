import { Router } from 'express';
import { asyncHandler, AppError } from '../../utils/errors';
import { getBranchLiveSnapshot } from '../queues/queues.service';

const router = Router();

/**
 * GET /api/v1/display/:branchId — Public real-time TV signage feed
 */
router.get(
  '/:branchId',
  asyncHandler(async (req, res) => {
    const snapshot = await getBranchLiveSnapshot(req.params.branchId);
    if (!snapshot.branch) {
      throw new AppError('Branch not found', 404, 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: {
        organization: snapshot.branch.organization,
        branch: {
          id: snapshot.branch.id,
          name: snapshot.branch.name,
          code: snapshot.branch.code,
        },
        summary: snapshot.summary,
        nowServing: snapshot.servingTickets,
        upNext: snapshot.waitingTickets.slice(0, 8),
        updatedAt: snapshot.updatedAt,
      },
    });
  })
);

export default router;
