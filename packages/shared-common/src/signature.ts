import jwt from 'jsonwebtoken';

export interface ClientJwtPayload {
  id: string;
  role: string;
  email: string;
}

export interface InternalJwtPayload {
  sub: string;
  role: string;
}

// Client JWT signing/verification
export const signClientToken = (payload: ClientJwtPayload, secret: string): string => {
  return jwt.sign(payload, secret, { expiresIn: '7d' });
};

export const verifyClientToken = (token: string, secret: string): ClientJwtPayload => {
  return jwt.verify(token, secret) as ClientJwtPayload;
};

// Gateway-to-Service Internal JWT signature (expires in 30 seconds)
export const signInternalToken = (payload: InternalJwtPayload, secret: string): string => {
  return jwt.sign(payload, secret, { expiresIn: '30s', issuer: 'careloop-gateway' });
};

export const verifyInternalToken = (token: string, secret: string): InternalJwtPayload => {
  return jwt.verify(token, secret, { issuer: 'careloop-gateway' }) as InternalJwtPayload;
};
