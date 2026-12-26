import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../../layouts/Layout.jsx";
import Alert from "../../components/Alert.jsx";
import Loading from "../../components/Loading.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import ProtectedRoute from "../../components/ProtectedRoute.jsx";
import { api } from "../../services/api.js";
import { rupiah, orderTotal } from "../../utils/format.js";
import { QrCodeIcon, WalletIcon, BankIcon, ShieldCheckIcon } from "../../components/Icons.jsx";

function PaymentContent({ onSourceResolved }) {
  const { id } = useParams();
  const nav = useNavigate();
  const [info, setInfo] = useState(null);
  const [method, setMethod] = useState("qris");
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [processing, setProcessing] = useState(false);

  function goToRedirect(url) {
    setRedirecting(true);
    if (url.startsWith("/")) nav(url, { replace: true });
    else window.location.href = url;
  }

  useEffect(() => {
    api.paymentInfo(id).then((d) => {
      if (d.redirectUrl) {
        goToRedirect(d.redirectUrl);
      } else {
        setInfo(d);
        if (d.order?.source) onSourceResolved?.(d.order.source);
      }
    }).catch((e) => setError(e.message));
  }, [id]);

  function handleFormSubmit(e) {
    e.preventDefault();
    setShowConfirm(true);
  }

  async function executePay() {
    setProcessing(true);
    setError("");
    try {
      const res = await api.paymentProcess(id, method);
      if (res.redirectUrl) {
        goToRedirect(res.redirectUrl);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
      setShowConfirm(false);
    }
  }

  if (redirecting) {
    return (
      <div className="flow-shell flow-shell-md">
        <Loading />
        <p className="muted center" style={{ textAlign: "center", marginTop: "12px" }}>
          Mengalihkan ke gerbang pembayaran aman...
        </p>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="flow-shell flow-shell-md">
        <div className="glow-card" style={{ maxWidth: "560px", margin: "24px auto" }}>
          <Alert type="danger">{error}</Alert>
          <Link to={`/orders/${id}`} className="btn btn-primary" style={{ marginTop: "16px" }}>
            ← Kembali ke Pesanan
          </Link>
        </div>
      </div>
    );
  }

  if (!info) return <Loading />;

  const order = info.order;
  const total = order.total_amount || orderTotal(order);

  const methodOptions = info.methods
    ? Object.entries(info.methods).map(([key, title]) => ({
        key,
        title,
        sub:
          key === "qris"
            ? "Scan QR via BCA, Mandiri, GoPay, OVO, Dana, LinkAja"
            : key === "gopay"
              ? "Pembayaran instan langsung dari aplikasi Gojek"
              : "Transfer VA otomatis terverifikasi 24 jam",
        icon: key === "qris" ? <QrCodeIcon size={20} /> : key === "gopay" ? <WalletIcon size={20} /> : <BankIcon size={20} />,
      }))
    : [
        { key: "qris", title: "QRIS All Payment", sub: "Scan QR via BCA, Mandiri, GoPay, OVO, Dana, LinkAja", icon: <QrCodeIcon size={20} /> },
        { key: "gopay", title: "GoPay & e-Wallet", sub: "Pembayaran instan langsung dari aplikasi Gojek", icon: <WalletIcon size={20} /> },
        { key: "bank_va", title: "Virtual Account (BCA)", sub: "Transfer VA otomatis terverifikasi 24 jam", icon: <BankIcon size={20} /> },
      ];

  return (
    <div className="flow-shell flow-shell-md">
      <div className="flow-head">
        <Link to={`/orders/${id}`} className="back-link-sm">
          ← Kembali ke Pesanan #{order.order_number}
        </Link>
        <h1>Pembayaran Pesanan Escrow</h1>
        <p>{order.title}</p>
      </div>

      {error && <Alert type="danger" style={{ marginBottom: "16px" }}>{error}</Alert>}

      <form onSubmit={handleFormSubmit}>
        <div className="flow-grid-wide">
          {/* Left Column: Payment Methods Selection */}
          <div className="glow-card">
            <h3 style={{ fontSize: "1rem", fontWeight: 650, color: "#0f172a", margin: "0 0 14px" }}>
              Pilih Metode Pembayaran
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
              {methodOptions.map((item) => {
                const active = method === item.key;
                return (
                  <label
                    key={item.key}
                    className={`pay-method-opt ${active ? "is-active" : ""}`}
                    onClick={() => setMethod(item.key)}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={item.key}
                      checked={active}
                      onChange={() => setMethod(item.key)}
                      style={{ width: "17px", height: "17px", accentColor: "#0284c7" }}
                    />
                    <span className="pay-method-ico">{item.icon}</span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <strong style={{ fontSize: "0.92rem", fontWeight: 600, color: "#0f172a" }}>{item.title}</strong>
                      <span style={{ fontSize: "0.78rem", color: "#64748b" }}>{item.sub}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button type="submit" className="btn btn-primary" style={{ flex: "1 1 200px", padding: "11px 20px", fontSize: "0.92rem", fontWeight: 600, borderRadius: "999px" }}>
                Lanjut ke Pembayaran ({rupiah(total)}) →
              </button>
              <Link to={`/orders/${id}`} className="btn" style={{ padding: "11px 20px", borderRadius: "999px", background: "#f1f5f9", color: "#475569", border: "none" }}>
                Batal
              </Link>
            </div>
          </div>

          {/* Right Column: Order Summary & Escrow Protection */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="glow-card">
              <h3 style={{ fontSize: "0.96rem", fontWeight: 650, color: "#0f172a", margin: "0 0 14px" }}>Rincian Tagihan</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.875rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Harga Jasa</span>
                  <strong style={{ color: "#0f172a", fontWeight: 600 }}>{rupiah(order.amount)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Biaya Layanan (5%)</span>
                  <strong style={{ color: "#0f172a", fontWeight: 600 }}>{rupiah(order.platform_fee)}</strong>
                </div>
                <hr style={{ border: "none", borderTop: "1px dashed #e2e8f0", margin: "4px 0" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.02rem" }}>
                  <strong style={{ color: "#0f172a", fontWeight: 650 }}>Total Bayar</strong>
                  <strong style={{ color: "#0284c7", fontWeight: 700 }}>{rupiah(total)}</strong>
                </div>
              </div>
            </div>

            <div className="glow-card is-info">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0369a1", fontWeight: 650, fontSize: "0.9rem", marginBottom: "6px" }}>
                <ShieldCheckIcon size={17} />
                <span>Jaminan Sistem Rekening Bersama</span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "#0c4a6e", lineHeight: 1.55, margin: 0 }}>
                Dana Anda tidak langsung ditransfer ke penjual, melainkan ditahan di Rekening Bersama Tolongin. Dana baru dikirim ke penjual setelah Anda mengonfirmasi pekerjaan selesai.
              </p>
            </div>
          </div>
        </div>
      </form>

      <ConfirmModal
        isOpen={showConfirm}
        title="Lanjut Pembayaran"
        message={`Lanjut pembayaran sebesar ${rupiah(total)} menggunakan metode ${method.toUpperCase()}?`}
        confirmText="Ya, Selesaikan"
        onConfirm={executePay}
        onCancel={() => setShowConfirm(false)}
        loading={processing}
      />
    </div>
  );
}

export default function PaymentMethodPage() {
  const [source, setSource] = useState("SERVICE");
  return (
    <Layout wide compact bgClass={source === "JOB" ? "app-kerja-bg" : "app-jasa-bg"}>
      <ProtectedRoute>
        <PaymentContent onSourceResolved={setSource} />
      </ProtectedRoute>
    </Layout>
  );
}
