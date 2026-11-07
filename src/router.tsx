import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// 1. إنشاء QueryClient واحد وثابت للملف بأكمله
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // الحفاظ على البيانات مؤمشة وثابتة لتجنب التصفير عند التحديث
      refetchOnWindowFocus: false,
    },
  },
});

// 2. إنشاء الـ router مرة واحدة وثابتة
export const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
});

// 3. دالة آمنة لإرجاع نفس الراوتر بدون إعادة إنشائه من جديد
export const getRouter = () => router;

// تسجيل الـ router للـ type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
