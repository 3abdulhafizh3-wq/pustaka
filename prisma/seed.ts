import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  const demoEmail = 'demo@pustaka.local';

  let user = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        nama: 'Pembaca Demo',
        email: demoEmail,
        passwordHash: hashPassword('password123'),
      },
    });
    console.log(`User demo dibuat: ${demoEmail} / password123`);
  } else {
    console.log(`User demo sudah ada: ${demoEmail}`);
  }

  const existingCount = await prisma.item.count({ where: { userId: user.id } });
  if (existingCount > 0) {
    console.log(`Data buku user demo sudah ada (${existingCount} item). Melewati seed item.`);
    return;
  }

  const sampleItems = [
    {
      judul: 'Bumi Manusia',
      kreator: 'Pramoedya Ananta Toer',
      kategori: 'Fiksi',
      status: 'selesai',
      rating: 5,
      catatan: 'Klasik sastra Indonesia yang kaya akan sejarah dan refleksi kemanusiaan.',
    },
    {
      judul: 'Atomic Habits',
      kreator: 'James Clear',
      kategori: 'Pengembangan Diri',
      status: 'selesai',
      rating: 5,
      catatan: 'Kerangka praktis membangun kebiasaan kecil yang konsisten setiap hari.',
    },
    {
      judul: 'Designing Data-Intensive Applications',
      kreator: 'Martin Kleppmann',
      kategori: 'Teknologi',
      status: 'baca',
      rating: 5,
      catatan: 'Sedang membaca bab replikasi dan partisi basis data terdistribusi.',
    },
    {
      judul: 'Laskar Pelangi',
      kreator: 'Andrea Hirata',
      kategori: 'Fiksi',
      status: 'selesai',
      rating: 4,
      catatan: 'Kisah hangat tentang persahabatan dan semangat belajar di Belitung.',
    },
    {
      judul: 'Filosofi Teras',
      kreator: 'Henry Manampiring',
      kategori: 'Pengembangan Diri',
      status: 'selesai',
      rating: 4,
      catatan: 'Pengantar Stoikisme yang ringan dan sangat relevan untuk kehidupan sehari-hari.',
    },
    {
      judul: 'Clean Architecture',
      kreator: 'Robert C. Martin',
      kategori: 'Teknologi',
      status: 'baca',
      rating: 4,
      catatan: 'Membantu merapikan batas domain dan dependensi di proyek backend.',
    },
    {
      judul: 'Sapiens: Riwayat Singkat Umat Manusia',
      kreator: 'Yuval Noah Harari',
      kategori: 'Sejarah',
      status: 'baca',
      rating: 4,
      catatan: 'Bagian Revolusi Kognitif sangat membuka wawasan tentang kerja sama manusia.',
    },
    {
      judul: 'Cantik Itu Luka',
      kreator: 'Eka Kurniawan',
      kategori: 'Fiksi',
      status: 'wishlist',
      rating: null,
      catatan: 'Direkomendasikan teman klub buku untuk dibaca bulan depan.',
    },
    {
      judul: 'Steve Jobs',
      kreator: 'Walter Isaacson',
      kategori: 'Biografi',
      status: 'wishlist',
      rating: null,
      catatan: 'Ingin mempelajari pendekatan desain produk dan perhatian terhadap detail.',
    },
    {
      judul: 'Cosmos',
      kreator: 'Carl Sagan',
      kategori: 'Sains',
      status: 'selesai',
      rating: 5,
      catatan: 'Penulisan sains yang puitis dan membangkitkan rasa ingin tahu tentang alam semesta.',
    },
    {
      judul: 'Laut Bercerita',
      kreator: 'Leila S. Chudori',
      kategori: 'Fiksi',
      status: 'wishlist',
      rating: null,
      catatan: 'Masuk daftar prioritas bacaan akhir pekan.',
    },
    {
      judul: 'The Pragmatic Programmer',
      kreator: 'Andrew Hunt & David Thomas',
      kategori: 'Teknologi',
      status: 'selesai',
      rating: 5,
      catatan: 'Tips rekayasa perangkat lunak yang tetap relevan lintas bahasa dan framework.',
    },
  ];

  await prisma.item.createMany({
    data: sampleItems.map((item) => ({
      ...item,
      userId: user.id,
    })),
  });

  console.log(`Berhasil menambahkan ${sampleItems.length} contoh buku ke katalog.`);
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
