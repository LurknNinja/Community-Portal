import { Header } from "@/components/layout/Header";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-7xl">
        {children}
      </main>
      <footer className="border-t bg-white py-6 text-center text-sm text-muted-foreground">
        <div className="container mx-auto px-4">
          <p>© {new Date().getFullYear()} Community Portal Hub. All rights reserved.</p>
          <p className="mt-1 text-xs">Built for better communities.</p>
        </div>
      </footer>
    </div>
  );
}
