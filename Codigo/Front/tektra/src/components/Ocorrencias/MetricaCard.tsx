import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
} from "lucide-react";

type Props = {
  title: string;
  value: number;
  subtitle: string;
  percentage: number;
  type: "danger" | "warning" | "success";
};

export default function MetricaCard({
  title,
  value,
  subtitle,
  percentage,
  type,
}: Props) {
  const icons = {
    danger: <AlertTriangle />,
    warning: <Clock3 />,
    success: <CheckCircle2 />,
  };

  return (
    <div className="metric-card">
      <div className="metric-content">
        <div className={`metric-icon ${type}`}>
          {icons[type]}
        </div>

        <div>
          <h4>{title}</h4>

          <h2>{value}</h2>

          <p>{subtitle}</p>
        </div>
      </div>

      <div className="metric-progress">
        <div
          className={`metric-progress-bar ${type}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <span className="metric-label">
        {percentage}% no total
      </span>
    </div>
  );
}