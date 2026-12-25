import Script from 'next/script';

export const metadata = {
  title: 'Aliyu Shop',
  description: 'Order directly from WhatsApp',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', margin: 0, backgroundColor: '#f4f4f9' }}>
        {children}
        <Script src="https://paystack.co" strategy="beforeInteractive" />
      </body>
    </html>
  );
}

