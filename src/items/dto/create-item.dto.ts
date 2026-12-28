import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const ITEM_STATUSES = ['baca', 'selesai', 'wishlist'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export class CreateItemDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Judul wajib berupa teks' })
  @MinLength(1, { message: 'Judul wajib diisi' })
  @MaxLength(160, { message: 'Judul maksimal 160 karakter' })
  judul: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Kreator wajib berupa teks' })
  @MinLength(1, { message: 'Kreator / penulis wajib diisi' })
  @MaxLength(120, { message: 'Kreator maksimal 120 karakter' })
  kreator: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Kategori wajib berupa teks' })
  @MinLength(1, { message: 'Kategori wajib diisi' })
  @MaxLength(60, { message: 'Kategori maksimal 60 karakter' })
  kategori: string;

  @IsOptional()
  @IsIn(ITEM_STATUSES, {
    message: 'Status harus salah satu dari: baca, selesai, wishlist',
  })
  status?: ItemStatus;

  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) return null;
    const num = Number(value);
    return Number.isNaN(num) ? value : num;
  })
  @IsOptional()
  @IsInt({ message: 'Rating harus berupa angka bulat 1 sampai 5' })
  @Min(1, { message: 'Rating minimal 1' })
  @Max(5, { message: 'Rating maksimal 5' })
  rating?: number | null;

  @Transform(({ value }) => {
    if (typeof value !== 'string') return value === undefined ? undefined : null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks' })
  @MaxLength(500, { message: 'Catatan maksimal 500 karakter' })
  catatan?: string | null;
}
