import { useState, useEffect } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GraphCard from "../GraphCard";
import useRuns from "../../hooks/useRuns";

function toISODateLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(dateInput) {
  const date = new Date(dateInput);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(dateInput, days) {
  const date = new Date(dateInput);
  date.setDate(date.getDate() + days);
  return date;
}

function getMonday(dateInput) {
  const date = startOfDay(dateInput);
  const day = (date.getDay() + 6) % 7;
  return addDays(date, -day);
}

function formatRangeLabel(startDate, endDate) {
  const monthNames = [
    "janvier",
    "fevrier",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "aout",
    "septembre",
    "octobre",
    "novembre",
    "decembre",
  ];

  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, "0");
    const month = monthNames[date.getMonth()];
    return `${day} ${month}`;
  };

  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

function WeeklyDistanceTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload;
  const value = Number(payload[0]?.value || 0).toFixed(1);

  return (
    <div
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "8px 10px",
        boxShadow: "0 4px 16px rgba(11, 35, 244, 0.08)",
      }}
    >
      <p
        style={{ margin: 0, fontSize: "11px", color: "var(--color-gray-dark)" }}
      >
        {point?.rangeLabel || ""}
      </p>
      <p
        style={{
          margin: "2px 0 0",
          fontSize: "12px",
          fontWeight: 600,
          color: "var(--color-primary)",
        }}
      >
        {value} km
      </p>
    </div>
  );
}

export default function WeeklyDistanceSection() {
  const [blockOffset, setBlockOffset] = useState(0);
  const [averageDistance, setAverageDistance] = useState(0);
  const [isChartHovered, setIsChartHovered] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState({
    startDate: null,
    endDate: null,
  });
  const [chartData, setChartData] = useState([]);

  const {
    data: runsData,
    isLoading,
    error,
  } = useRuns(selectedPeriod.startDate, selectedPeriod.endDate);

  useEffect(() => {
    const today = startOfDay(new Date());
    const currentWeekMonday = getMonday(today);
    const blockStart = addDays(currentWeekMonday, -21 - blockOffset * 28);
    const blockEnd = blockOffset === 0 ? today : addDays(blockStart, 27);
    const startDate = toISODateLocal(blockStart);
    const endDate = toISODateLocal(blockEnd);

    setSelectedPeriod({ startDate, endDate });
  }, [blockOffset]);

  useEffect(() => {
    if (!selectedPeriod.startDate || !selectedPeriod.endDate) {
      return;
    }

    const periodStart = startOfDay(selectedPeriod.startDate);
    const periodEnd = startOfDay(selectedPeriod.endDate);

    const weeks = Array.from({ length: 4 }, (_, index) => {
      const weekStart = addDays(periodStart, index * 7);
      const nominalWeekEnd = addDays(weekStart, 6);
      const weekEnd = nominalWeekEnd > periodEnd ? periodEnd : nominalWeekEnd;

      return {
        week: `S${index + 1}`,
        distanceSum: 0,
        runCount: 0,
        rangeLabel: formatRangeLabel(weekStart, weekEnd),
      };
    });

    (runsData || []).forEach((run) => {
      const runDate = startOfDay(run.date);

      if (runDate < periodStart || runDate > periodEnd) {
        return;
      }

      const diffDays = Math.floor((runDate - periodStart) / 86400000);
      const weekIndex = Math.floor(diffDays / 7);

      if (weekIndex < 0 || weekIndex > 3) {
        return;
      }

      weeks[weekIndex].distanceSum += run.distance;
      weeks[weekIndex].runCount += 1;
    });

    const nextChartData = weeks.map((week) => ({
      week: week.week,
      avgDistance:
        week.runCount > 0
          ? Number((week.distanceSum / week.runCount).toFixed(1))
          : 0,
      rangeLabel: week.rangeLabel,
    }));

    setChartData(nextChartData);

    const totalDistanceSum = weeks.reduce((sum, w) => sum + w.distanceSum, 0);
    const totalRunCount = weeks.reduce((sum, w) => sum + w.runCount, 0);
    const overallAverage =
      totalRunCount > 0 ? totalDistanceSum / totalRunCount : 0;
    setAverageDistance(overallAverage.toFixed(1));
  }, [runsData, selectedPeriod.startDate, selectedPeriod.endDate]);

  const periodLabel =
    selectedPeriod.startDate && selectedPeriod.endDate
      ? formatRangeLabel(
          startOfDay(selectedPeriod.startDate),
          startOfDay(selectedPeriod.endDate),
        )
      : "";

  if (isLoading) {
    return <p>Chargement...</p>;
  }

  return (
    <GraphCard
      info={`${averageDistance} km en moyenne`}
      color="primary"
      description="Distance moyenne par semaine sur 4 semaines glissantes"
      periodSelectorProps={{
        label: periodLabel,
        canGoPrev: true,
        canGoNext: blockOffset > 0,
        onPrev: () => {
          setBlockOffset((prev) => prev + 1);
        },
        onNext: () => {
          setBlockOffset((prev) => Math.max(0, prev - 1));
        },
      }}
    >
      {!error && (runsData || []).length === 0 && (
        <p>Aucune donnée disponible pour ces 4 semaines.</p>
      )}
      <ResponsiveContainer width="100%" height={310}>
        <BarChart
          data={chartData}
          onMouseEnter={() => setIsChartHovered(true)}
          onMouseLeave={() => setIsChartHovered(false)}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="week"
            tick={{ fontSize: 11 }}
            tickMargin={10}
            padding={{ left: 8, right: 8 }}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            tickMargin={10}
            domain={[0, "auto"]}
            tickCount={4}
          />
          <Tooltip
            shared
            cursor={{ fill: "rgba(11, 35, 244, 0.08)" }}
            content={<WeeklyDistanceTooltip />}
          />
          <Legend
            wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
            formatter={(value) => (
              <span style={{ color: "var(--color-gray-dark)" }}>{value}</span>
            )}
          />
          <Bar
            dataKey="avgDistance"
            name="Distance moy. (km)"
            barSize={14}
            fill={
              isChartHovered
                ? "var(--color-primary)"
                : "var(--color-primary-light)"
            }
            activeBar={{ fill: "var(--color-primary)" }}
            radius={30}
          />
        </BarChart>
      </ResponsiveContainer>
    </GraphCard>
  );
}
