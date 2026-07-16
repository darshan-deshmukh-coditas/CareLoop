import { Router, type RequestHandler } from "express";
import { Role } from "../types/index.js";

type Fn = {
  (path: string, ...handlers: RequestHandler[]): void;
  (path: string, roles: Role[], ...handlers: RequestHandler[]): void;
};

type method = 'get' | 'post' | 'put' | 'patch' | 'delete';
const methods: method[] = ['get', 'post', 'put', 'patch', 'delete'];

export type CustomRouterType = {
  get: Fn;
  post: Fn;
  put: Fn;
  patch: Fn;
  delete: Fn;
  Public: () => CustomRouterType;
  newRouter: Router;
};

export const roleAuthMiddleware = (allowedRoles: Role[] = []) => {
  return (req: any, res: any, next: any) => {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as Role;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    next();
  };
};

export const factoryRouter = (): CustomRouterType => {
  const router = Router();
  const customRouter = {} as CustomRouterType;
  let isPublic = false;

  for (const method of methods) {
    customRouter[method] = (path: string, rolesOrHandler?: Role[] | RequestHandler, ...handlers: RequestHandler[]) => {
      const actualHandlers = handlers as RequestHandler[];
      
      if (isPublic) {
        isPublic = false;
        if (typeof rolesOrHandler === 'function') {
          router[method](path, rolesOrHandler, ...actualHandlers);
        } else {
          router[method](path, ...actualHandlers);
        }
        return;
      }

      if (Array.isArray(rolesOrHandler)) {
        router[method](path, roleAuthMiddleware(rolesOrHandler), ...actualHandlers);
      } else {
        router[method](path, roleAuthMiddleware([]), rolesOrHandler as RequestHandler, ...actualHandlers);
      }
    };
  }

  customRouter.newRouter = router;
  customRouter.Public = () => {
    isPublic = true;
    return customRouter;
  };

  return customRouter;
};

export class Route {
  private static registeredPaths: string[] = [];
  constructor(
    public path: string,
    public router: Router
  ) {
    if (!path.startsWith('/')) throw new Error(`${path} should start with /`);
    if (Route.registeredPaths.includes(path)) throw new Error(`${path} is already registered.`);

    Route.registeredPaths.push(path);
  }
}

export type Routes = Route[];
