import jwt from 'jsonwebtoken';

export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error('Configura JWT_SECRET con al menos 32 caracteres en backend/.env.');
  }

  return secret;
}

export function issueToken(userId: string): string {
  return jwt.sign({}, jwtSecret(), { subject: userId, expiresIn: '1h', algorithm: 'HS256' });
}

export function verifyToken(token: string): string | undefined {
  const secret = jwtSecret();

  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload !== 'string' && typeof payload.exp === 'number') {
      return payload.sub;
    }
  } catch {
    return undefined;
  }

  return undefined;
}
