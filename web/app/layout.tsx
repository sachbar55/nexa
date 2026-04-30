import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hiraf Admin — Tableau de bord',
  description: 'Marketplace artisans Maroc / Algérie — Administration',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="antialiased bg-gray-50 text-gray-900">{children}</body>
    </html>
  );
}
