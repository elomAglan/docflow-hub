// src/lib/format.ts

/* ==============================
   FORMAT BYTES → UI
============================== */

export function formatBytes(bytes: number, decimals = 2): string {
  if (!bytes || bytes <= 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

/* ==============================
   CONVERSIONS
============================== */

export function goToBytes(go: number): number {
  return go * 1024 * 1024 * 1024;
}