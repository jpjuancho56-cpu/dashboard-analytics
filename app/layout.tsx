import "./globals.css";

export const metadata = { title: "Dashboard unificado" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-tremor-background-muted text-tremor-content-strong">
        {children}
      </body>
    </html>
  );
}
