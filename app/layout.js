import Script from 'next/script';

export const metadata = {
  title: 'Shopping Apes',
  description: 'Order directly from WhatsApp',
};

export default function RootLayout({ children }) {
  const paystackJsHost = ['js', 'paystack', 'co'].join('.');
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', margin: 0, backgroundColor: '#f4f4f9' }}>
        {children}
        <Script src={`https://${paystackJsHost}/v1/inline.js`} strategy="beforeInteractive" />
      </body>
    </html>
  );
}
