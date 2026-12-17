import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

// Checks req.body with a zod schema and replaces it with the parsed (typed) value.
export function validateBody(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: 'Invalid data', details: result.error.issues.map((i) => i.message) });
      return;
    }
    req.body = result.data;
    next();
  };
}
