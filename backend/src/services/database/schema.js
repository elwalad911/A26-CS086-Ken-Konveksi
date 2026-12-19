/**
 * DEPRECATED — TIDAK ADA AUTO-DDL DI REQUEST PATH.
 *
 * Skema database dikelola sepenuhnya lewat migration Supabase di
 * `backend/db/migrations/` dan diterapkan di project Supabase.
 *
 * Modul ini sengaja tidak membaca `backend/db/schema.sql`, tidak menjalankan
 * DDL, dan tidak menyimpan cache schema. Jangan menambahkan auto-DDL kembali
 * ke jalur import/request.
 */

module.exports = {};
