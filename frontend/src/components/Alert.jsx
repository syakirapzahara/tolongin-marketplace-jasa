import React from "react";
import { CheckCircleIcon, AlertTriangleIcon, XCircleIcon, InfoCircleIcon } from "./Icons.jsx";

export default function Alert({ type = "error", style, children }) {
  if (!children) return null;
  const isSuccess = type === "success";
  const isWarn = type === "warn" || type === "warning";
  const isInfo = type === "info";

  const icon = isSuccess
    ? <CheckCircleIcon size={17} />
    : isWarn
      ? <AlertTriangleIcon size={17} />
      : isInfo
        ? <InfoCircleIcon size={17} />
        : <XCircleIcon size={17} />;

  const alertClass = isSuccess
    ? "alert-success"
    : isWarn
      ? "alert-warn"
      : isInfo
        ? "alert-info"
        : "alert-danger";

  return (
    <div className={`alert ${alertClass}`} style={style}>
      <span style={{ display: "inline-flex", alignItems: "center", marginTop: "1px", flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1, lineHeight: 1.45 }}>{children}</div>
    </div>
  );
}
