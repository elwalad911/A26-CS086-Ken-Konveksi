#!/usr/bin/env node
/**
 * Upload 30 foto produk DS ke Supabase Storage + daftarkan ke product_images.
 *
 * Pemakaian:
 *   node scripts/uploadCatalogImages.js --dir "<folder-foto>"            (dry-run, default)
 *   node scripts/uploadCatalogImages.js --dir "<folder-foto>" --apply
 *   node scripts/uploadCatalogImages.js --dir "<folder-foto>" --apply --approve
 *
 * Opsi:
 *   --dir <path>  Folder berisi 30 file JPG (read-only, tidak diubah).
 *   --dry-run     Validasi & tampilkan rencana upload tanpa menulis apa pun (default).
 *   --apply       Unggah foto ke bucket product-images lalu upsert product_images.
 *   --approve     Bersamaan dengan --apply: set permission_approved = true.
 *   --help        Tampilkan bantuan.
 *
 * Prasyarat --apply:
 *   - SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL ada di backend/.env
 *   - Migration 20261220020000_sync_ds_catalog_and_storage sudah diterapkan
 *   - `npm run db:init` sudah dijalankan (produk DS ada di tabel products)
 *
 * Script TIDAK mencetak nilai secret/token. Tanpa dependency tambahan
 * (hanya pg + Node native fetch/fs/path).
 */

const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const DS = require('../src/data/dsCatalogData');

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIME_BY_EXTENSION = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

function parseArgs(argv) {
  const args = {
    dir: null,
    apply: false,
    approve: false,
    help: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--dir') {
      args.dir = argv[index + 1] ?? null;
      index += 1;
    } else if (token.startsWith('--dir=')) {
      args.dir = token.slice('--dir='.length);
    } else if (token === '--apply') {
      args.apply = true;
    } else if (token === '--approve') {
      args.approve = true;
    } else if (token === '--dry-run') {
      args.apply = false;
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    } else {
      throw new Error(`Argumen tidak dikenal: ${token}`);
    }
  }

  return args;
}

function printHelp() {
  console.log(
    [
      'Pemakaian:',
      '  node scripts/uploadCatalogImages.js --dir "<folder-foto>" [--dry-run]',
      '  node scripts/uploadCatalogImages.js --dir "<folder-foto>" --apply [--approve]',
      '',
      'Tanpa --apply, script berjalan dalam mode dry-run (tidak menulis apa pun).'
    ].join('\n')
  );
}

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildPlan(photoDir) {
  const products = [...DS.products].sort((left, right) =>
    left.product_code.localeCompare(right.product_code)
  );
  const plan = [];
  const warnings = [];
  const errors = [];

  if (!photoDir) {
    throw new Error('Argumen --dir "<folder-foto>" wajib diisi.');
  }

  const resolvedDir = path.resolve(photoDir);
  if (!fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    throw new Error(`Folder foto tidak ditemukan: ${resolvedDir}`);
  }

  for (const product of products) {
    const filePath = path.join(resolvedDir, product.photo_file);
    const entry = {
      product_code: product.product_code,
      product_name: product.name,
      model: product.model,
      slug: product.slug,
      file_name: product.photo_file,
      file_path: filePath,
      exists: false,
      size: 0,
      mime: null,
      extension: path.extname(product.photo_file).toLowerCase(),
      object_path: '',
      status: 'OK'
    };

    if (!ALLOWED_EXTENSIONS.has(entry.extension)) {
      entry.status = 'ERROR';
      errors.push(
        `${product.product_code}: ekstensi "${entry.extension}" tidak didukung (hanya jpg/jpeg/png/webp).`
      );
      plan.push(entry);
      continue;
    }

    if (!fs.existsSync(filePath)) {
      entry.status = 'ERROR';
      errors.push(`${product.product_code}: file tidak ditemukan (${product.photo_file}).`);
      plan.push(entry);
      continue;
    }

    const stat = fs.statSync(filePath);
    entry.exists = true;
    entry.size = stat.size;

    if (stat.size === 0) {
      entry.status = 'ERROR';
      errors.push(`${product.product_code}: file kosong (${product.photo_file}).`);
      plan.push(entry);
      continue;
    }
    if (stat.size > MAX_FILE_BYTES) {
      entry.status = 'ERROR';
      errors.push(
        `${product.product_code}: ukuran ${formatBytes(stat.size)} melebihi batas 5 MB.`
      );
      plan.push(entry);
      continue;
    }

    const header = Buffer.alloc(16);
    const fd = fs.openSync(filePath, 'r');
    try {
      fs.readSync(fd, header, 0, header.length, 0);
    } finally {
      fs.closeSync(fd);
    }
    const detected = detectImageType(header);
    const expected = MIME_BY_EXTENSION[entry.extension];
    if (!detected) {
      entry.status = 'ERROR';
      errors.push(`${product.product_code}: isi file bukan gambar JPG/PNG/WEBP yang valid.`);
      plan.push(entry);
      continue;
    }
    if (detected !== expected) {
      entry.status = 'ERROR';
      errors.push(
        `${product.product_code}: tipe file (${detected}) tidak cocok dengan ekstensi ${entry.extension}.`
      );
      plan.push(entry);
      continue;
    }
    entry.mime = detected;

    const extension = entry.extension === '.jpeg' ? '.jpg' : entry.extension;
    entry.object_path = `products/${product.product_code}/${product.slug}${extension}`;
    plan.push(entry);
  }

  // Peringatan khusus PR027: nama file menyebut "lengan pendek", sedangkan
  // model di katalog DS adalah "Kemeja Lengan Panjang – American Drill".
  const pr027 = plan.find((entry) => entry.product_code === 'PR027');
  if (pr027 && /lengan\s+pendek/i.test(pr027.file_name)) {
    warnings.push(
      `PR027: nama file "${pr027.file_name}" menyebut "lengan pendek", ` +
        `sedangkan model katalog DS adalah "${pr027.model} – ${pr027.product_name.split(' – ')[1] ?? ''}". ` +
        'Verifikasi foto secara manual sebelum menjalankan --apply --approve.'
    );
  }

  // Deteksi umum ketidakcocokan lengan pendek/panjang antara nama file & model.
  for (const entry of plan) {
    if (entry.product_code === 'PR027') continue;
    const fileShort = /lengan\s+pendek/i.test(entry.file_name);
    const fileLong = /lengan\s+panjang/i.test(entry.file_name);
    const modelShort = /lengan\s+pendek/i.test(entry.model);
    const modelLong = /lengan\s+panjang/i.test(entry.model);
    if (
      (fileShort && modelLong) ||
      (fileLong && modelShort)
    ) {
      warnings.push(
        `${entry.product_code}: nama file "${entry.file_name}" dan model "${entry.model}" berbeda varian lengan. Verifikasi manual.`
      );
    }
  }

  return { plan, warnings, errors, resolvedDir };
}

function printTable(plan, bucket) {
  const headers = ['No', 'Kode', 'Produk', 'File', 'Ukuran', 'Tipe', 'Objek Storage', 'Status'];
  const rows = plan.map((entry, index) => [
    String(index + 1),
    entry.product_code,
    entry.product_name,
    entry.file_name,
    entry.exists ? formatBytes(entry.size) : '-',
    entry.mime ?? '-',
    entry.object_path ? `${bucket}/${entry.object_path}` : '-',
    entry.status
  ]);

  const widths = headers.map((header, columnIndex) =>
    Math.max(
      header.length,
      ...rows.map((row) => String(row[columnIndex] ?? '').length)
    )
  );

  const formatRow = (row) =>
    row
      .map((cell, columnIndex) => String(cell ?? '').padEnd(widths[columnIndex]))
      .join(' | ');

  console.log(formatRow(headers));
  console.log(widths.map((width) => '-'.repeat(width)).join('-+-'));
  for (const row of rows) {
    console.log(formatRow(row));
  }
}

async function uploadObject({ supabaseUrl, serviceRoleKey, bucket, objectPath, buffer, mime }) {
  const encodedPath = objectPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/${encodeURIComponent(
    bucket
  )}/${encodedPath}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      'Content-Type': mime,
      'x-upsert': 'true',
      'cache-control': '3600'
    },
    body: buffer
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `Upload Storage gagal (${response.status}) untuk ${objectPath}: ${text.slice(0, 300)}`
    );
  }
}

function getPublicUrl(supabaseUrl, bucket, objectPath) {
  const encodedPath = objectPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${encodeURIComponent(
    bucket
  )}/${encodedPath}`;
}

async function applyPlan(plan, { approve, bucket }) {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl) {
    throw new Error('SUPABASE_URL belum diisi di backend/.env.');
  }
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY belum diisi di backend/.env.');
  }

  const postgres = require('../src/services/database/postgres');
  if (!postgres.isDatabaseConfigured()) {
    throw new Error('DATABASE_URL belum diisi di backend/.env.');
  }

  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    const codes = plan.map((entry) => entry.product_code);
    const { rows } = await client.query(
      'SELECT product_code FROM public.products WHERE product_code = ANY($1::text[])',
      [codes]
    );
    const existing = new Set(rows.map((row) => row.product_code));
    const missing = codes.filter((code) => !existing.has(code));
    if (missing.length > 0) {
      throw new Error(
        `Produk belum ada di database: ${missing.join(', ')}. Jalankan "npm run db:init" terlebih dahulu.`
      );
    }

    let uploaded = 0;
    await client.query('BEGIN');
    try {
      for (const entry of plan) {
        const buffer = fs.readFileSync(entry.file_path);
        await uploadObject({
          supabaseUrl,
          serviceRoleKey,
          bucket,
          objectPath: entry.object_path,
          buffer,
          mime: entry.mime
        });
        uploaded += 1;

        const imageUrl = getPublicUrl(supabaseUrl, bucket, entry.object_path);
        await client.query(
          `INSERT INTO public.product_images
             (product_id, image_url, alt_text, sort_order, permission_approved)
           SELECT p.id, $2, $3, 0, $4
             FROM public.products p
            WHERE p.product_code = $1
           ON CONFLICT (product_id, md5(image_url)) DO UPDATE SET
             alt_text = EXCLUDED.alt_text,
             permission_approved = public.product_images.permission_approved OR EXCLUDED.permission_approved`,
          [
            entry.product_code,
            imageUrl,
            `${entry.product_name} – foto produk Ken Konveksi`,
            Boolean(approve)
          ]
        );
        console.log(`  [${uploaded}/${plan.length}] ${entry.product_code} -> ${entry.object_path}`);
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    }

    return uploaded;
  } finally {
    client.release();
    await postgres.closeDatabase();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (args.approve && !args.apply) {
    throw new Error('--approve hanya boleh dipakai bersama --apply.');
  }

  const bucket = process.env.SUPABASE_STORAGE_PRODUCT_BUCKET?.trim() || 'product-images';
  const { plan, warnings, errors, resolvedDir } = buildPlan(args.dir);

  console.log(`Folder foto   : ${resolvedDir}`);
  console.log(`Bucket tujuan : ${bucket}`);
  console.log(`Mode          : ${args.apply ? (args.approve ? 'APPLY + APPROVE' : 'APPLY') : 'DRY-RUN (tidak ada perubahan)'}`);
  console.log('');

  printTable(plan, bucket);

  console.log('');
  if (warnings.length > 0) {
    console.log('PERINGATAN:');
    for (const warning of warnings) {
      console.log(`  - ${warning}`);
    }
    console.log('');
  }

  const validCount = plan.filter((entry) => entry.status === 'OK').length;
  console.log(`Validasi: ${validCount}/${plan.length} foto siap.`);

  if (errors.length > 0) {
    console.log('KESALAHAN:');
    for (const error of errors) {
      console.log(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  if (!args.apply) {
    console.log('Dry-run selesai. Jalankan dengan --apply (opsional --approve) untuk mengunggah.');
    return;
  }

  const uploaded = await applyPlan(plan, { approve: args.approve, bucket });
  console.log(
    `Selesai: ${uploaded}/${plan.length} foto diunggah. permission_approved = ${Boolean(
      args.approve
    )}.`
  );
}

main()
  .catch((error) => {
    console.error(`\n[UPLOAD GAGAL] ${error.message}`);
    process.exitCode = 1;
  });
