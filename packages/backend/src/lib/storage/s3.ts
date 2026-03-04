import type { StorageProvider } from './index.js';

// S3 implementation — requires @aws-sdk/client-s3 at runtime
// Stubbed to avoid hard dependency; will be fully implemented when deploying to production

export class S3StorageProvider implements StorageProvider {
  async upload(_key: string, _buffer: Buffer, _mimeType: string): Promise<void> {
    throw new Error('S3 storage provider not yet implemented. Set STORAGE_PROVIDER=local for development.');
  }

  async download(_key: string): Promise<Buffer> {
    throw new Error('S3 storage provider not yet implemented.');
  }

  async delete(_key: string): Promise<void> {
    throw new Error('S3 storage provider not yet implemented.');
  }
}
