import { useLoaderData } from "react-router-dom";
import UserProfileCard from "../components/UserProfileCard";
import HeartRateSection from "../components/HeartRateSection";
import WeeklyDistanceSection from "../components/WeeklyDistanceSection";
import WeeklyRecap from "../components/WeeklyRecap";
import "./dashboard.css";

// ── Component ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user, runs, currentWeekStart, currentWeekEnd } = useLoaderData();

  return (
    <div id="dashboard" className="fade-page">
      <UserProfileCard user={user} />

      <div className="charts-row">
        <div className="charts-row__left">
          <WeeklyDistanceSection />
        </div>
        <div className="charts-row__right">
          <HeartRateSection initialRuns={runs} />
        </div>
      </div>

      <WeeklyRecap
        user={user}
        initialRuns={runs}
        currentWeekStart={currentWeekStart}
        currentWeekEnd={currentWeekEnd}
      />
    </div>
  );
}
