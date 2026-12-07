/**
 * JokiLaporan.id — Single Source of Truth for Packages & Pricing (scripts/packages.js)
 * All pricing displays, checkout, FAQ, dashboard, and feature gating read from this file.
 */

const PACKAGES = {
  basic: {
    id: 'basic',
    aliasId: 'free',
    name: 'Basic',
    badge: 'Gratis',
    badgeClass: 'badge-neutral',
    price: 0,
    priceStr: 'Gratis',
    period: 'sekali pakai',
    reportLimit: 1,
    maxActivities: 10,
    maxPhotos: 20,
    canDocx: false,
    canPdfNoWatermark: false,
    watermarkText: 'VERSI GRATIS',
    revisions: 0,
    revisionText: 'Tidak tersedia revisi AI',
    aiAssisted: false,
    aiDescription: 'Template Terstruktur Standar',
    formats: ['PDF (Watermark)'],
    formatText: 'PDF (dengan watermark)',
    sponsorReward: true,
    sponsorText: 'Mendukung sponsor reward (15-30 detik)',
    features: [
      '1x Dokumen Laporan PKL',
      'Download format PDF',
      'Template standar SMK nasional',
      'Live preview dokumen lengkap',
      'Didukung sponsor reward singkat'
    ],
    limitations: [
      'Belum termasuk file DOCX (Word)',
      'Dokumen memuat watermark versi gratis',
      'Tanpa revisi AI'
    ]
  },

  pro: {
    id: 'pro',
    aliasId: 'pro',
    name: 'Pro',
    badge: 'Terpopuler',
    badgeClass: 'badge-success',
    price: 30000,
    priceStr: 'Rp 30.000',
    period: 'sekali bayar',
    reportLimit: 1,
    maxActivities: 50,
    maxPhotos: 100,
    canDocx: true,
    canPdfNoWatermark: true,
    watermarkText: null,
    revisions: 5,
    revisionText: 'Hingga 5x revisi data',
    aiAssisted: false,
    aiDescription: 'Template laporan dinamis akademis',
    formats: ['PDF', 'DOCX (Word)'],
    formatText: 'PDF + DOCX (Word bisa diedit)',
    sponsorReward: false,
    sponsorText: 'Tanpa iklan & proses langsung',
    features: [
      '1x Dokumen Laporan PKL lengkap',
      'Download PDF & DOCX (Word)',
      'Tanpa Watermark & Bebas Iklan',
      'Hingga 5x revisi data laporan',
      'Bisa diedit fleksibel di Microsoft Word / WPS',
      'Template variasi dinamis sesuai jurusan'
    ],
    limitations: [
      'Maksimal 1 laporan per pesanan'
    ]
  },

  premium: {
    id: 'premium',
    aliasId: 'premium',
    name: 'Premium (AI-Assisted)',
    badge: 'Rekomendasi AI',
    badgeClass: 'badge-warning',
    price: 50000,
    priceStr: 'Rp 50.000',
    period: 'sekali bayar',
    reportLimit: 3,
    maxActivities: -1, // Unlimited
    maxPhotos: -1,     // Unlimited
    canDocx: true,
    canPdfNoWatermark: true,
    watermarkText: null,
    revisions: 10,
    revisionText: 'Hingga 10x revisi data & AI',
    aiAssisted: true,
    aiDescription: 'AI Writing Assistant (BAB I, IV, & V)',
    formats: ['PDF', 'DOCX (Word)'],
    formatText: 'PDF + DOCX (Word bisa diedit)',
    sponsorReward: false,
    sponsorText: 'Tanpa iklan & prioritas proses',
    features: [
      'Hingga 3x Dokumen Laporan PKL berbeda',
      'Download PDF & DOCX (Word)',
      'Asistensi AI untuk merapikan Bab I, IV, & V',
      'Tanpa Watermark & Bebas Iklan',
      'Hingga 10x revisi data laporan',
      'Kegiatan & foto dokumentasi tanpa batas',
      'Dukungan asistensi penyesuaian format'
    ],
    limitations: []
  }
};

// Helper: Get plan by either id ('basic', 'pro', 'premium') or alias ('free')
function getPackageConfig(planId) {
  if (!planId) return PACKAGES.pro;
  const normalized = String(planId).toLowerCase().trim();
  if (normalized === 'free' || normalized === 'basic') return PACKAGES.basic;
  if (normalized === 'pro') return PACKAGES.pro;
  if (normalized === 'premium') return PACKAGES.premium;
  return PACKAGES.pro;
}

// Export for browser and node
if (typeof window !== 'undefined') {
  window.PACKAGES = PACKAGES;
  window.getPackageConfig = getPackageConfig;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PACKAGES, getPackageConfig };
}
