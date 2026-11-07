export const getRouter = () => {
  const queryClient = new QueryClient();
  const router = createRouter({ ... });
  return router;
};
