import fs from 'fs/promises';
import path from 'path';
import type { StorageProvider } from './index.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

export class LocalStorageProvider implements StorageProvider {
  async upload(key: string, buffer: Buffer, _mimeType: string): Promise<void> {
    const filePath = path.join(UPLOAD_DIR, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, buffer);
  }

  async download(key: string): Promise<Buffer> {
    const filePath = path.join(UPLOAD_DIR, key);
    return fs.readFile(filePath);
  }

  async delete(key: string): Promise<void> {
    const filePath = path.join(UPLOAD_DIR, key);
    await fs.unlink(filePath).catch(() => {});
  }
}
