import type { Request, Response, NextFunction } from 'express';

export function errorHandler(
  error: any, 
  req: Request, 
  res: Response, 
  next: NextFunction
) {
  console.error('Error:', error);
  res.status(500).json({ error: 'Internal server error' });
}