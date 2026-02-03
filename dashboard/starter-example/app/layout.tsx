import AuthGuard from "@/app/ui/auth-guard";
import ShowProvider from "@/app/ui/show-provider";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthGuard>
          <ShowProvider>{children}</ShowProvider>
        </AuthGuard>
      </body>
    </html>
  );
}
