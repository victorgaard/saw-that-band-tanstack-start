import { createFileRoute } from "@tanstack/react-router";
import { useGlobalData } from "./__root";

export const Route = createFileRoute("/")({
  component: App,
});

function App() {
  const { user, bands } = useGlobalData();

  if (!user) return <>No user found</>;
  if (!bands.length) return <>No bands for {user.username}</>;

  return (
    <div className="min-h-screen bg-linear-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
      <pre className="text-xs">{JSON.stringify(bands, null, 2)}</pre>
    </div>
  );
}
