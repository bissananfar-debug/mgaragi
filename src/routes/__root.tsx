import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CharterGate } from "@/components/Charter";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { StoreProvider } from "@/lib/store";
import { AuthProvider } from "@/hooks/use-auth";
import { Header, Footer } from "@/components/Shell";
import { SupportWidget } from "@/components/SupportWidget";
import { ImageGuard } from "@/components/ImageGuard";
import { THEME_SCRIPT } from "@/lib/theme";
import { AppShell } from "@/components/AppShell";
import { MobileNav } from "@/components/MobileNav";
import { VisitTracker } from "@/components/VisitTracker";
import { SearchTracker } from '@/components/SearchTracker';
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { missingBrowserConfiguration } from "@/lib/hosting-config";
import { Button } from "@/components/ui/button";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const configurationMissing = missingBrowserConfiguration(import.meta.env).length > 0;
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {configurationMissing ? "Garagi — إعدادات الاستضافة غير مكتملة" : "Garagi — تعذر تحميل الصفحة"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {configurationMissing ? "يجب على صاحب الموقع إضافة إعدادات الاتصال في الاستضافة ثم إعادة النشر." : "حدث خطأ أثناء تحميل الصفحة. أعد المحاولة بعد قليل."}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{configurationMissing ? "Configuration d’hébergement incomplète. Ajoutez les paramètres de connexion et redéployez le site." : "Cette page n’a pas pu être chargée. Réessayez dans quelques instants."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Réessayer · إعادة المحاولة
          </Button>
          <Button asChild variant="outline"><a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Accueil · الرئيسية
          </a></Button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: () => {
    if (missingBrowserConfiguration(import.meta.env).length) {
      throw new Error("Garagi hosting configuration is incomplete");
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Garagi · كراجي" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#1b3a66" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Garagi" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Cairo:wght@500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@500;600;700&family=IBM+Plex+Sans:wght@500;600;700&display=swap" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider><StoreProvider>
        <div className="min-h-screen bg-background">
          <Header />
          <main><Outlet /></main>
          <Footer />
          <SupportWidget />
          <CharterGate />
          <MobileNav />
          <AppShell />
          <ImageGuard />
          <VisitTracker />
        <SearchTracker />
        </div>
      </StoreProvider></AuthProvider>
    </QueryClientProvider>
  );
}
