import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
  Await,
  createRootRouteWithContext,
  defer,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createContext, Suspense, useContext } from "react";
import type { Band, User } from "@/lib/server/database.types";
import { supabaseServer } from "@/lib/server/supabase";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import TanStackQueryProvider from "../integrations/tanstack-query/root-provider";
import appCss from "../styles.css?url";

type RouterContext = {
  queryClient: QueryClient;
};

type GlobalDataContextType = {
  user: User | null;
  bands: Omit<Band, "user_id">[];
};

const GlobalDataContext = createContext<GlobalDataContextType | null>(null);

export const useGlobalData = () => {
  const context = useContext(GlobalDataContext);
  if (!context)
    throw new Error("useGlobalData must be used within GlobalDataProvider");
  return context;
};

export const getUserData = createServerFn({ method: "GET" }).handler(
  async () => {
    const request = getRequest();
    const url = new URL(request.url);
    const username = url.hostname.split(".")[0];

    const { data: user } = await supabaseServer
      .from("Users")
      .select()
      .eq("username", username)
      .single();

    if (!user) return { user: null, bands: [] };

    const { data: bands } = await supabaseServer
      .from("Bands")
      .select("id, band, genre, picture, concerts")
      .eq("user_id", user.id)
      .order("band", { ascending: true });

    return { user, bands: bands || [] };
  },
);

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Saw that Band" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  loader: () => ({
    deferredGlobalData: defer(getUserData()),
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: () => <>Not found</>,
  errorComponent: () => <>Error, please halp</>,
});

function RootComponent() {
  const { deferredGlobalData } = Route.useLoaderData();
  return (
    <Suspense fallback={<div>Loading app...</div>}>
      <Await promise={deferredGlobalData}>
        {(data) => (
          <GlobalDataContext.Provider
            value={{ user: data.user, bands: data.bands }}
          >
            <Outlet />
          </GlobalDataContext.Provider>
        )}
      </Await>
    </Suspense>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <TanStackQueryProvider>
          {children}
          <TanStackDevtools
            config={{ position: "bottom-right" }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              TanStackQueryDevtools,
            ]}
          />
        </TanStackQueryProvider>
        <Scripts />
      </body>
    </html>
  );
}
