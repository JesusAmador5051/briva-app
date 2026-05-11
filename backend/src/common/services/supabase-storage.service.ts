import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseStorageService {
  private readonly client: SupabaseClient<any, 'public', any>;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    this.client = createClient<any, 'public', any>(
      this.configService.getOrThrow<string>('SUPABASE_URL'),
      this.configService.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY'),
    );
    this.bucket = this.configService.getOrThrow<string>(
      'SUPABASE_STORAGE_BUCKET',
    );
  }

  async uploadBase64(
    base64: string,
    mimeType: string,
    path: string,
  ): Promise<string> {
    const buffer = Buffer.from(base64, 'base64');

    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(path, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      throw new InternalServerErrorException(
        `Error al subir imagen: ${error.message}`,
      );
    }

    const { data } = this.client.storage.from(this.bucket).getPublicUrl(path);
    return data.publicUrl;
  }
}
