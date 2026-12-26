import React from "react";
import { CheckCircleIcon, AlertTriangleIcon, XCircleIcon, InfoCircleIcon } from "./Icons.jsx";

export default function Alert({ type = "error", style, onClose, children }) {
  if (!children) return null;
  const isSuccess = type === "success";
  const isWarn = type === "warn" || type === "warning";
  const isInfo = type === "info";

  const icon = isSuccess
    ? <CheckCircleIcon size={15} />
    : isWarn
      ? <AlertTriangleIcon size={15} />
      : isInfo
        ? <InfoCircleIcon size={15} />
        : <XCircleIcon size={15} />;

  const alertClass = isSuccess
    ? "alert-success"
    : isWarn
      ? "alert-warn"
      : isInfo
        ? "alert-info"
        : "alert-danger";

  return (
    <div className={`alert ${alertClass}`} role={isSuccess || isInfo ? "status" : "alert"} style={style}>
      <span className="alert-ico" aria-hidden="true">{icon}</span>
      <div className="alert-body">{children}</div>
      {typeof onClose === "function" && (
        <button
          type="button"
          className="alert-close"
          onClick={onClose}
          aria-label="Tutup pesan"
        >
          ×
        </button>
      )}
    </div>
  );
}
