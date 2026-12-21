import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AppError } from './AppError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

const moduleCache = new Map();

function resolveSrcPath(relativePath) {
  return path.resolve(SRC_ROOT, relativePath);
}

export function code0FileExists(relativePath) {
  return fs.existsSync(resolveSrcPath(relativePath));
}

export async function loadCode0Module(relativePath, activityLabel) {
  if (moduleCache.has(relativePath)) {
    return moduleCache.get(relativePath);
  }

  const fullPath = resolveSrcPath(relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new AppError(
      `Reserved Code0 dependency missing: server/src/${relativePath} (${activityLabel}). Complete this activity in Code0 before using this endpoint.`,
      503
    );
  }

  const imported = await import(pathToFileURL(fullPath).href);
  moduleCache.set(relativePath, imported);
  return imported;
}

export async function loadOptionalCode0Module(relativePath) {
  if (!code0FileExists(relativePath)) {
    return null;
  }
  return loadCode0Module(relativePath, 'Code0');
}

export async function getModel(modelName) {
  const mod = await loadCode0Module(`models/${modelName}.js`, 'Code0 Activity 1 — Database Models');
  return mod.default || mod[modelName];
}

export function getCode0ModuleStatus() {
  const models = ['User.js', 'Ticket.js', 'Comment.js', 'ActivityLog.js', 'Notification.js'].every(
    (file) => code0FileExists(`models/${file}`)
  );
  const auth = [
    'controllers/authController.js',
    'routes/authRoutes.js',
    'middleware/authMiddleware.js',
    'middleware/roleMiddleware.js',
    'services/authService.js',
    'utils/tokenUtils.js',
  ].every((file) => code0FileExists(file));
  const tickets = [
    'controllers/ticketController.js',
    'routes/ticketRoutes.js',
    'services/ticketService.js',
    'validators/ticketValidator.js',
  ].every((file) => code0FileExists(file));
  const assignmentAndSla = [
    'services/assignmentService.js',
    'services/slaService.js',
    'utils/slaCalculator.js',
  ].every((file) => code0FileExists(file));

  return { models, auth, tickets, assignmentAndSla };
}
