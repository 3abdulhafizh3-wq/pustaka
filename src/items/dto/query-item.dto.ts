import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ITEM_STATUSES, type ItemStatus } from './create-item.dto';

export const ITEM_SORTS = [
  'terbaru',
  'terlama',
  'judul_asc',
  'judul_desc',
  'rating_desc',
] as const;
export type ItemSort = (typeof ITEM_SORTS)[number];

export class QueryItemDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  search?: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  kategori?: string;

  @IsOptional()
  @IsIn(ITEM_STATUSES, {
    message: 'Filter status harus salah satu dari: baca, selesai, wishlist',
  })
  status?: ItemStatus;

  @IsOptional()
  @IsIn(ITEM_SORTS, {
    message: 'Urutan tidak valid',
  })
  sort?: ItemSort;
}
