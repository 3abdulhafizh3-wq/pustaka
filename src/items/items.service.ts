import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { QueryItemDto } from './dto/query-item.dto';

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: number, query: QueryItemDto) {
    const where: Prisma.ItemWhereInput = { userId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.kategori) {
      where.kategori = query.kategori;
    }

    if (query.search) {
      where.OR = [
        { judul: { contains: query.search, mode: 'insensitive' } },
        { kreator: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ItemOrderByWithRelationInput[] = [
      { updatedAt: 'desc' },
      { id: 'desc' },
    ];

    switch (query.sort) {
      case 'terlama':
        orderBy = [{ createdAt: 'asc' }, { id: 'asc' }];
        break;
      case 'judul_asc':
        orderBy = [{ judul: 'asc' }];
        break;
      case 'judul_desc':
        orderBy = [{ judul: 'desc' }];
        break;
      case 'rating_desc':
        orderBy = [
          { rating: { sort: 'desc', nulls: 'last' } },
          { updatedAt: 'desc' },
        ];
        break;
      default:
        orderBy = [{ updatedAt: 'desc' }, { id: 'desc' }];
        break;
    }

    return this.prisma.item.findMany({
      where,
      orderBy,
    });
  }

  async getSummary(userId: number) {
    const [grouped, ratingAgg, categoryRows] = await Promise.all([
      this.prisma.item.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.item.aggregate({
        where: { userId, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      this.prisma.item.findMany({
        where: { userId },
        distinct: ['kategori'],
        select: { kategori: true },
        orderBy: { kategori: 'asc' },
      }),
    ]);

    const statusCounts: Record<'baca' | 'selesai' | 'wishlist', number> = {
      baca: 0,
      selesai: 0,
      wishlist: 0,
    };

    for (const row of grouped) {
      if (
        row.status === 'baca' ||
        row.status === 'selesai' ||
        row.status === 'wishlist'
      ) {
        statusCounts[row.status] = row._count._all;
      }
    }

    const total =
      statusCounts.baca + statusCounts.selesai + statusCounts.wishlist;

    return {
      total,
      statusCounts,
      avgRating:
        ratingAgg._avg.rating !== null
          ? Number(ratingAgg._avg.rating.toFixed(1))
          : null,
      ratedCount: ratingAgg._count.rating,
      categories: categoryRows.map((c) => c.kategori),
    };
  }

  async findOne(userId: number, id: number) {
    const item = await this.prisma.item.findFirst({
      where: { id, userId },
    });
    if (!item) {
      throw new NotFoundException('Item tidak ditemukan.');
    }
    return item;
  }

  async create(userId: number, dto: CreateItemDto) {
    return this.prisma.item.create({
      data: {
        userId,
        judul: dto.judul,
        kreator: dto.kreator,
        kategori: dto.kategori,
        status: dto.status ?? 'wishlist',
        rating: dto.rating ?? null,
        catatan: dto.catatan ?? null,
      },
    });
  }

  async update(userId: number, id: number, dto: UpdateItemDto) {
    await this.findOne(userId, id);

    const data: Prisma.ItemUpdateInput = {};
    if (dto.judul !== undefined) data.judul = dto.judul;
    if (dto.kreator !== undefined) data.kreator = dto.kreator;
    if (dto.kategori !== undefined) data.kategori = dto.kategori;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.rating !== undefined) data.rating = dto.rating;
    if (dto.catatan !== undefined) data.catatan = dto.catatan;

    return this.prisma.item.update({
      where: { id },
      data,
    });
  }

  async remove(userId: number, id: number) {
    await this.findOne(userId, id);
    await this.prisma.item.delete({
      where: { id },
    });
    return { message: 'Item berhasil dihapus.' };
  }
}
