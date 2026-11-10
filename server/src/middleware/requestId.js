import { v4 as uuidv4 } from 'uuid';

export function requestIdMiddleware(req, res, next) {
  const incomingId = req.header('x-request-id');
  req.id = incomingId || uuidv4();
  res.setHeader('x-request-id', req.id);
  next();
}
