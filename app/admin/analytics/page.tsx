import AnalyticsDashboard from "@/components/admin/analytics/AnalyticsDashboard";
import { requireAdminAnalyticsRole } from "@/lib/analytics/require-admin-analytics";

export const metadata = {
  title: "Analytics"
};

export default async function AdminAnalyticsPage() {
  await requireAdminAnalyticsRole();
  return <AnalyticsDashboard />;
}