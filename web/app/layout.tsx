import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Control Logístico K',
  description: 'Capa de operación logística sobre SAP',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
