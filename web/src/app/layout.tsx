import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GymSync AI',
  description: 'Intelligent gym management platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
