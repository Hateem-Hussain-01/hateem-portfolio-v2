import type { Metadata } from "next";

export const metadata: Metadata = {
  description: "Browser-local admin for the Hateem Hussain portfolio.",
  robots: { follow: false, index: false },
  title: "Admin — Hateem Portfolio",
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
