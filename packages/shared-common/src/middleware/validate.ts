import { ZodSchema } from 'zod';

const check = (type: 'body' | 'query' | 'params') => 
  (schema: ZodSchema) => 
    (req: any, res: any, next: any) => {
      try {
        req[type] = schema.parse(req[type]);
        next();
      } catch (err: any) {
        const error = {
          statusCode: 400,
          message: 'BAD REQUEST',
          error: err.issues || err.message
        };
        next(error);
      }
    };

export const body = check('body');
export const params = check('params');
export const query = check('query');
