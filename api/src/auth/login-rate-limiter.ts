import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_TRACKED_KEYS = 10_000;

@Injectable()
export class LoginRateLimiter {
  private readonly attempts = new Map<string, number[]>();

  assertAllowed(key: string): void {
    const recent = this.recentAttempts(key);
    if (recent.length >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Demasiados intentos de inicio de sesión. Intenta de nuevo más tarde.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  register(key: string): void {
    const recent = this.recentAttempts(key);
    recent.push(Date.now());
    this.attempts.set(key, recent);

    if (this.attempts.size > MAX_TRACKED_KEYS) {
      const now = Date.now();
      for (const [trackedKey, timestamps] of this.attempts) {
        const recent = timestamps.filter(
          (timestamp) => now - timestamp < WINDOW_MS,
        );
        if (recent.length === 0) this.attempts.delete(trackedKey);
        else this.attempts.set(trackedKey, recent);
      }
    }
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private recentAttempts(key: string): number[] {
    const now = Date.now();
    return (this.attempts.get(key) ?? []).filter(
      (timestamp) => now - timestamp < WINDOW_MS,
    );
  }
}
