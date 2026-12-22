import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HALF SOUL — Interior Design · Spaces with Soul',
  description: 'We transform spaces into meaningful experiences through thoughtful design, timeless aesthetics, and attention to every detail.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
