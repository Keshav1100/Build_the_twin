import "./globals.css";
export const metadata = {
  title: "MIRAI | Customer & KYC",
  description: "Simulated customer identity and KYC review",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
