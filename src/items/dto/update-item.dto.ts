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
import { ITEM_STATUSES, type ItemStatus } from './create-item.dto';

export class UpdateItemDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString({ message: 'Judul wajib berupa teks' })
  @MinLength(1, { message: 'Judul tidak boleh kosong' })
  @MaxLength(160, { message: 'Judul maksimal 160 karakter' })
  judul?: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString({ message: 'Kreator wajib berupa teks' })
  @MinLength(1, { message: 'Kreator tidak boleh kosong' })
  @MaxLength(120, { message: 'Kreator maksimal 120 karakter' })
  kreator?: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString({ message: 'Kategori wajib berupa teks' })
  @MinLength(1, { message: 'Kategori tidak boleh kosong' })
  @MaxLength(60, { message: 'Kategori maksimal 60 karakter' })
  kategori?: string;

  @IsOptional()
  @IsIn(ITEM_STATUSES, {
    message: 'Status harus salah satu dari: baca, selesai, wishlist',
  })
  status?: ItemStatus;

  @Transform(({ value }) => {
    if (value === undefined) return undefined;
    if (value === '' || value === null) return null;
    const num = Number(value);
    return Number.isNaN(num) ? value : num;
  })
  @IsOptional()
  @IsInt({ message: 'Rating harus berupa angka bulat 1 sampai 5' })
  @Min(1, { message: 'Rating minimal 1' })
  @Max(5, { message: 'Rating maksimal 5' })
  rating?: number | null;

  @Transform(({ value }) => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks' })
  @MaxLength(500, { message: 'Catatan maksimal 500 karakter' })
  catatan?: string | null;
}
