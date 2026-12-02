import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'Jelajah Sukabumi — Portal Berita, Wisata & Informasi Terkini',
  description:
    'Portal informasi terpercaya seputar berita terkini, destinasi wisata alam, kuliner khas, dan budaya Kabupaten dan Kota Sukabumi.',
  icons: {
    icon: '/jelajah-sukabumi.png',
    shortcut: '/jelajah-sukabumi.png',
    apple: '/jelajah-sukabumi.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={poppins.variable}>
      <body className={`${poppins.className} antialiased bg-slate-50 text-slate-900`}>
        {children}
      </body>
    </html>
  );
}