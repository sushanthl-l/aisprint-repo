import 'server-only';

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 32;
const SESSION_EXPIRY_DAYS = 7;

/**
 * Hash a password using PBKDF2-SHA256
 * Returns format: salt:hash (both hex-encoded)
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  
  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  
  const saltHex = Array.from(salt)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return `${saltHex}:${hashHex}`;
}

/**
 * Verify a password against a stored hash
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [saltHex, expectedHashHex] = storedHash.split(':');
  
  if (!saltHex || !expectedHashHex) {
    return false;
  }
  
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  
  const salt = new Uint8Array(
    saltHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
  );
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  
  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return hashHex === expectedHashHex;
}

interface SessionData {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  expiresAt: number;
}

/**
 * Create a signed session cookie
 */
export async function createSession(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}): Promise<string> {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error('SESSION_SECRET environment variable is not set');
  }
  
  const expiresAt = Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
  
  const sessionData: SessionData = {
    userId: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    expiresAt,
  };
  
  const encoder = new TextEncoder();
  const dataString = JSON.stringify(sessionData);
  const dataBuffer = encoder.encode(dataString);
  
  const keyBuffer = encoder.encode(sessionSecret);
  const key = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, dataBuffer);
  const signature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  const sessionValue = `${dataString}.${signature}`;
  
  return sessionValue;
}

/**
 * Verify and parse a session cookie
 * Returns session data if valid, null otherwise
 */
export async function verifySession(
  sessionCookie: string
): Promise<SessionData | null> {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    return null;
  }
  
  const parts = sessionCookie.split('.');
  if (parts.length !== 2) {
    return null;
  }
  
  const [dataString, signature] = parts;
  
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(dataString);
  const keyBuffer = encoder.encode(sessionSecret);
  
  const key = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  
  const signatureBytes = new Uint8Array(
    signature.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16))
  );
  
  const isValid = await crypto.subtle.verify(
    'HMAC',
    key,
    signatureBytes,
    dataBuffer
  );
  
  if (!isValid) {
    return null;
  }
  
  try {
    const sessionData: SessionData = JSON.parse(dataString);
    
    if (sessionData.expiresAt < Date.now()) {
      return null;
    }
    
    return sessionData;
  } catch {
    return null;
  }
}

/**
 * Create session cookie string with proper attributes
 */
export function createSessionCookie(sessionValue: string): string {
  const maxAge = SESSION_EXPIRY_DAYS * 24 * 60 * 60;
  const isProduction = process.env.NODE_ENV === 'production';
  
  return `session=${sessionValue}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isProduction ? '; Secure' : ''}`;
}

/**
 * Create a cookie string to clear the session
 */
export function clearSessionCookie(): string {
  return 'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
}
