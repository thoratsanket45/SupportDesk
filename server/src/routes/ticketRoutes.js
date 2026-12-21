import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { USER_ROLES } from '../constants/enums.js';
import * as ticketController from '../controllers/ticketController.js';
import {
  assignTicketSchema,
  createTicketSchema,
  updatePrioritySchema,
  updateStatusSchema,
  updateTicketSchema,
  validateTicketQuery,
} from '../validators/ticketValidator.js';

const router = Router();

router.use(authenticate);
router.get('/', validateTicketQuery, ticketController.list);
router.post('/', authorize(USER_ROLES.CUSTOMER), validateBody(createTicketSchema), ticketController.create);
router.get('/:id', ticketController.getById);
router.patch('/:id', validateBody(updateTicketSchema), ticketController.update);
router.delete('/:id', authorize(USER_ROLES.ADMIN), ticketController.remove);
router.patch('/:id/status', authorize(USER_ROLES.CUSTOMER, USER_ROLES.AGENT, USER_ROLES.ADMIN), validateBody(updateStatusSchema), ticketController.updateStatus);
router.patch('/:id/priority', authorize(USER_ROLES.AGENT, USER_ROLES.ADMIN), validateBody(updatePrioritySchema), ticketController.updatePriority);
router.patch('/:id/assign', authorize(USER_ROLES.ADMIN), validateBody(assignTicketSchema), ticketController.assign);

export default router;
