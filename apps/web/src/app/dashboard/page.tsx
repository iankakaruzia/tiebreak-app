import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "../../services";
import Dashboard from "./dashboard";
import GuestDashboard from "./guest-dashboard";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ guest?: string | string[] }>;
}) {
  const query = await searchParams;

  if (query.guest === "1") {
    return <GuestDashboard />;
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome {session.user.name}</p>
      <Dashboard session={session} />
    </div>
  );
}
