import session from 'express-session';
import { v4 as uuidv4 } from 'uuid';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { sessions } from '../db/schema/index.js';

class DrizzleSessionStore extends session.Store {
  async get(
    sid: string,
    callback: (err: unknown, session?: session.SessionData | null) => void,
  ) {
    try {
      const [row] = await db
        .select()
        .from(sessions)
        .where(eq(sessions.id, sid));

      if (!row || new Date(row.expiresAt) < new Date()) {
        return callback(null, null);
      }

      const data = row.data as session.SessionData;
      callback(null, data);
    } catch (err) {
      callback(err);
    }
  }

  async set(
    sid: string,
    sessionData: session.SessionData,
    callback?: (err?: unknown) => void,
  ) {
    try {
      const maxAge = sessionData.cookie?.maxAge ?? 24 * 60 * 60 * 1000;
      const expiresAt = new Date(Date.now() + maxAge);
      const userId = (sessionData as SessionDataWithUser).userId;
      const organizationId = (sessionData as SessionDataWithUser).organizationId;

      await db
        .insert(sessions)
        .values({
          id: sid,
          userId: userId ?? '00000000-0000-0000-0000-000000000000',
          organizationId: organizationId ?? '00000000-0000-0000-0000-000000000000',
          data: sessionData as unknown as Record<string, unknown>,
          expiresAt,
        })
        .onConflictDoUpdate({
          target: sessions.id,
          set: {
            data: sessionData as unknown as Record<string, unknown>,
            expiresAt,
          },
        });

      callback?.();
    } catch (err) {
      callback?.(err);
    }
  }

  async destroy(sid: string, callback?: (err?: unknown) => void) {
    try {
      await db.delete(sessions).where(eq(sessions.id, sid));
      callback?.();
    } catch (err) {
      callback?.(err);
    }
  }
}

interface SessionDataWithUser extends session.SessionData {
  userId?: string;
  organizationId?: string;
}

export function createSessionMiddleware() {
  return session({
    store: new DrizzleSessionStore(),
    secret: process.env.SESSION_SECRET || 'dev-session-secret',
    resave: false,
    saveUninitialized: false,
    genid: () => uuidv4(),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  });
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    organizationId?: string;
  }
}
