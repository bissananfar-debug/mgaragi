import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { getRouter } from "@/router";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("isolates router state between SSR requests", () => {
    expect(getRouter()).not.toBe(getRouter());
  });

  it("isolates query data between SSR requests", () => {
    const first = getRouter();
    const second = getRouter();
    first.options.context.queryClient.setQueryData(["request-private"], "first request");
    expect(second.options.context.queryClient.getQueryData(["request-private"])).toBeUndefined();
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
