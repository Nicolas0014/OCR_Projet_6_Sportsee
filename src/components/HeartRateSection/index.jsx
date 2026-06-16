import { useEffect, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GraphCard from "../GraphCard";
import { formatWeekLabel } from "../../utils/formatHelpers";
import { getWeekBounds } from "../../utils/dateHelpers";
import useRuns from "../../hooks/useRuns";

const DAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function getStartOfWeekMonday(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d;
}

export default function HeartRateSection({ initialRuns = [] }) {
  const [currentWeekSelected, setCurrentWeekSelected] = useState(new Date());
  const [averageBpm, setAverageBpm] = useState(0);
  const [isChartHovered, setIsChartHovered] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(() =>
    getWeekBounds(new Date()),
  );
  const [chartData, setChartData] = useState([]);

  const currentWeekMonday = getStartOfWeekMonday(new Date());
  const isInitialWeek =
    getStartOfWeekMonday(currentWeekSelected).getTime() ===
    currentWeekMonday.getTime();

  const {
    data: fetchedRuns = [],
    isLoading,
    error,
  } = useRuns(
    isInitialWeek ? null : selectedPeriod.startWeek,
    isInitialWeek ? null : selectedPeriod.endWeek,
  );

  const runsData = isInitialWeek ? initialRuns : fetchedRuns;

  useEffect(() => {
    setSelectedPeriod(getWeekBounds(currentWeekSelected));
  }, [currentWeekSelected]);

  useEffect(() => {
    const dataByDay = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    (runsData || []).forEach((run) => {
      const date = new Date(run.date);
      const dayIndex = (date.getDay() + 6) % 7;
      dataByDay[dayIndex].push(run);
    });

    const nextChartData = DAY_LABELS.map((label, day) => {
      const dayRuns = dataByDay[day];

      if (!dayRuns.length) {
        return { day, label, minBpm: null, maxBpm: null, moyBpm: null };
      }

      const minBpm = Math.min(...dayRuns.map((run) => run.heartRate.min));
      const maxBpm = Math.max(...dayRuns.map((run) => run.heartRate.max));
      const moyBpm =
        dayRuns.reduce((sum, run) => sum + run.heartRate.average, 0) /
        dayRuns.length;

      return {
        day,
        label,
        minBpm,
        maxBpm,
        moyBpm: Number(moyBpm.toFixed(1)),
      };
    });

    setChartData(nextChartData);
  }, [runsData]);

  useEffect(() => {
    const valid = chartData.filter((item) => item.moyBpm !== null);
    if (valid.length === 0) {
      setAverageBpm(0);
      return;
    }

    const total = valid.reduce((sum, item) => sum + item.moyBpm, 0);
    setAverageBpm(Number((total / valid.length).toFixed(1)));
  }, [chartData]);

  if (isLoading) {
    return <p>Chargement...</p>;
  }

  return (
    <GraphCard
      info={`${averageBpm} BPM en moyenne`}
      color="secondary"
      description="Fréquence cardiaque moyenne"
      periodSelectorProps={{
        label: formatWeekLabel(currentWeekSelected),
        canGoPrev: true,
        canGoNext:
          getStartOfWeekMonday(currentWeekSelected) <
          getStartOfWeekMonday(new Date()),
        onPrev: () => {
          setCurrentWeekSelected((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() - 7);
            return next;
          });
        },
        onNext: () => {
          setCurrentWeekSelected((prev) => {
            const currentMonday = getStartOfWeekMonday(prev);
            const todayMonday = getStartOfWeekMonday(new Date());
            if (currentMonday >= todayMonday) return prev;
            const next = new Date(prev);
            next.setDate(next.getDate() + 7);
            return next;
          });
        },
      }}
    >
      {!error && runsData.length === 0 && (
        <p>Aucune donnée disponible pour cette semaine.</p>
      )}
      <ResponsiveContainer width="100%" height={310}>
        <ComposedChart
          data={chartData}
          onMouseEnter={() => setIsChartHovered(true)}
          onMouseLeave={() => setIsChartHovered(false)}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11 }}
            tickMargin={10}
            padding={{ left: 8, right: 8 }}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            tickMargin={10}
            domain={[120, 180]}
            tickCount={4}
            allowDecimals={false}
          />
          <Tooltip
            formatter={(val, name) => [val !== null ? `${val} bpm` : "-", name]}
            labelFormatter={(label) => `Jour ${label}`}
          />
          <Legend
            wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
            formatter={(value) => (
              <span style={{ color: "var(--color-gray-dark)" }}>{value}</span>
            )}
          />
          <Bar
            dataKey="minBpm"
            name="Min BPM"
            barSize={14}
            fill="var(--color-secondary-light)"
            radius={30}
          />
          <Bar
            dataKey="maxBpm"
            name="Max BPM"
            barSize={14}
            fill="var(--color-secondary)"
            radius={30}
          />
          <Line
            type="monotone"
            dataKey="moyBpm"
            name="Moy BPM"
            stroke={
              isChartHovered
                ? "var(--color-primary)"
                : "var(--color-primary-light)"
            }
            strokeWidth={2}
            dot={{
              r: 3,
              fill: "var(--color-primary)",
              stroke: "var(--color-primary)",
            }}
            activeDot={{
              r: 4,
              fill: "var(--color-primary)",
              stroke: "var(--color-primary)",
            }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </GraphCard>
  );
}
