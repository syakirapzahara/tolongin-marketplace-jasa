import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../../layouts/Layout.jsx";
import Alert from "../../components/Alert.jsx";
import Loading from "../../components/Loading.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import { api } from "../../services/api.js";
import { rupiah, paymentStatusLabel } from "../../utils/format.js";
import { CopyIcon, WalletIcon, ShieldCheckIcon, CheckCircleIcon } from "../../components/Icons.jsx";

export default function GatewayPayPage() {
  const { code } = useParams();
  const nav = useNavigate();
  const [tx, setTx] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);
  const [returnUrl, setReturnUrl] = useState(null);

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "",
    confirmTone: "primary",
    onConfirm: null,
  });

  useEffect(() => {
    load();
  }, [code]);

  function goToReturnUrl(target) {
    if (!target) return;
    if (target.startsWith("/")) {
      nav(target);
    } else {
      window.location.href = target;
    }
  }

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await api.getTransaction(code);
      setTx(data);
      const lookup = await api.lookupReturn(code);
      if (lookup?.return_url) setReturnUrl(lookup.return_url);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function triggerPayConfirm() {
    setConfirmModal({
      isOpen: true,
      title: "Konfirmasi Pembayaran Escrow",
      message: `Apakah Anda yakin ingin membayar sebesar ${rupiah(tx?.amount)} melalui ${tx?.payment_method?.toUpperCase() || "QRIS"}? Dana Anda akan ditahan secara aman di Rekening Bersama Tolongin.`,
      confirmText: "Ya, Selesaikan Pembayaran",
      confirmTone: "success",
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        await executePay();
      },
    });
  }

  function triggerCancelConfirm() {
    setConfirmModal({
      isOpen: true,
      title: "Batalkan Transaksi",
      message: "Apakah Anda yakin ingin membatalkan transaksi pembayaran ini?",
      confirmText: "Ya, Batalkan",
      confirmTone: "danger",
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        await executeFail();
      },
    });
  }

  async function executePay() {
    setPaying(true);
    setError("");
    setSuccess("");
    try {
      const result = await api.payTransaction(code);
      if (result.error) {
        setError(result.error);
        await load();
        return;
      }
      setSuccess("Pembayaran berhasil dikonfirmasi. Mengalihkan kembali ke pesanan...");
      await load();
      setTimeout(async () => {
        const lookup = await api.lookupReturn(code).catch(() => null);
        goToReturnUrl(lookup?.return_url || returnUrl);
      }, 1100);
    } catch (e) {
      setError(e.message);
    } finally {
      setPaying(false);
    }
  }

  async function executeFail() {
    setPaying(true);
    try {
      await api.failTransaction(code);
      setError("Transaksi pembayaran telah dibatalkan.");
      await load();
      const lookup = await api.lookupReturn(code).catch(() => null);
      const back = lookup?.return_url || returnUrl;
      if (back) {
        setTimeout(() => goToReturnUrl(back), 1000);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setPaying(false);
    }
  }

  const backHref = returnUrl || "/dashboard";
  const isInternalReturn = backHref.startsWith("/");

  return (
    <Layout wide compact bgClass="app-jasa-bg">
      <div className="flow-shell flow-shell-md">
        {loading ? (
          <Loading />
        ) : !tx ? (
          <div className="glow-card" style={{ maxWidth: "560px", margin: "24px auto" }}>
            <Alert type="danger">{error || "Transaksi tidak ditemukan"}</Alert>
            <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: "14px" }}>
              Ke Beranda Saya
            </Link>
          </div>
        ) : (
          <>
            <div className="flow-head">
              {isInternalReturn ? (
                <Link to={backHref} className="back-link-sm">
                  ← {returnUrl ? "Kembali ke Pesanan" : "Beranda Saya"}
                </Link>
              ) : (
                <a href={backHref} className="back-link-sm">
                  ← Kembali ke Pesanan
                </a>
              )}
              <h1>Gerbang Pembayaran Escrow</h1>
              <p>Selesaikan pembayaran untuk mengaktifkan proteksi rekening bersama Tolongin.</p>
            </div>

            {error && <Alert type="danger" style={{ marginBottom: "16px" }}>{error}</Alert>}
            {success && <Alert type="success" style={{ marginBottom: "16px" }}>{success}</Alert>}

            <div className="flow-grid-even">
              {/* LEFT COLUMN: QRIS / Virtual Account / GoPay */}
              <div className="glow-card" style={{ textAlign: "center" }}>
                {tx.payment_method === "qris" && (
                  <div>
                    <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "14px", background: "#dc2626", color: "#fff", padding: "6px 18px", borderRadius: "999px", fontWeight: 700, fontSize: "0.85rem", letterSpacing: "0.06em" }}>
                      <span>QRIS</span>
                      <span style={{ fontSize: "0.68rem", fontWeight: 500, opacity: 0.9 }}>NATIONAL QR CODE</span>
                    </div>

                    <div className="gateway-qr-frame">
                      <svg width="176" height="176" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect width="100" height="100" fill="white" />
                        <rect x="5" y="5" width="30" height="30" fill="#0f172a" />
                        <rect x="9" y="9" width="22" height="22" fill="white" />
                        <rect x="13" y="13" width="14" height="14" fill="#0f172a" />
                        <rect x="65" y="5" width="30" height="30" fill="#0f172a" />
                        <rect x="69" y="9" width="22" height="22" fill="white" />
                        <rect x="73" y="13" width="14" height="14" fill="#0f172a" />
                        <rect x="5" y="65" width="30" height="30" fill="#0f172a" />
                        <rect x="9" y="69" width="22" height="22" fill="white" />
                        <rect x="13" y="73" width="14" height="14" fill="#0f172a" />
                        <rect x="40" y="10" width="15" height="5" fill="#0f172a" />
                        <rect x="40" y="20" width="10" height="15" fill="#0f172a" />
                        <rect x="10" y="40" width="20" height="10" fill="#0f172a" />
                        <rect x="40" y="40" width="20" height="20" rx="3" fill="#0284c7" />
                        <rect x="65" y="40" width="15" height="10" fill="#0f172a" />
                        <rect x="40" y="65" width="10" height="25" fill="#0f172a" />
                        <rect x="55" y="65" width="25" height="10" fill="#0f172a" />
                        <rect x="65" y="80" width="25" height="15" fill="#0f172a" />
                      </svg>
                    </div>

                    <h4 style={{ fontSize: "1rem", fontWeight: 650, color: "#0f172a", margin: "4px 0 4px" }}>
                      {tx.merchant_name || "Tolongin Escrow Safe Pay"}
                    </h4>
                    <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "0 auto 14px", maxWidth: "340px", lineHeight: 1.5 }}>
                      Buka aplikasi e-Wallet (GoPay, OVO, Dana, ShopeePay, BCA Mobile, Livin) lalu scan kode QR di atas.
                    </p>
                  </div>
                )}

                {tx.payment_method === "bank_va" && (
                  <div style={{ padding: "8px 0" }}>
                    <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#0284c7", background: "#e0f2fe", padding: "5px 14px", borderRadius: "999px" }}>
                      VIRTUAL ACCOUNT BCA
                    </span>
                    <div className="gateway-va-box">
                      <span style={{ fontSize: "0.74rem", color: "#64748b", fontWeight: 600, display: "block", marginBottom: "6px" }}>
                        NOMOR VIRTUAL ACCOUNT
                      </span>
                      <strong style={{ fontSize: "1.45rem", fontWeight: 700, color: "#0f172a", letterSpacing: "0.08em", display: "block" }}>
                        8808 {String(tx.id).padStart(8, "0")}
                      </strong>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(`8808${String(tx.id).padStart(8, "0")}`);
                          setCopiedVa(true);
                          setTimeout(() => setCopiedVa(false), 2000);
                        }}
                        className="btn btn-sm btn-primary"
                        style={{ marginTop: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                      >
                        <CopyIcon size={14} />
                        {copiedVa ? "Tersalin" : "Salin Nomor VA"}
                      </button>
                    </div>
                  </div>
                )}

                {tx.payment_method === "gopay" && (
                  <div style={{ padding: "18px 0" }}>
                    <div style={{ width: "52px", height: "52px", borderRadius: "14px", background: "#e0f2fe", color: "#0284c7", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}>
                      <WalletIcon size={24} />
                    </div>
                    <h4 style={{ fontSize: "1.05rem", fontWeight: 650, color: "#0f172a", margin: "4px 0 6px" }}>
                      Pembayaran Instan GoPay
                    </h4>
                    <p style={{ fontSize: "0.84rem", color: "#64748b", margin: "0 auto", maxWidth: "320px", lineHeight: 1.5 }}>
                      Klik tombol konfirmasi di bawah untuk langsung memverifikasi transaksi GoPay Anda.
                    </p>
                  </div>
                )}

                {tx.status === "PENDING" && (
                  <div style={{ display: "flex", gap: "10px", marginTop: "16px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={triggerPayConfirm}
                      disabled={paying}
                      style={{ flex: "1.3 1 180px", padding: "11px 16px", borderRadius: "999px", fontWeight: 600 }}
                    >
                      {paying ? "Memproses..." : `Simulasi Bayar (${rupiah(tx.amount)}) →`}
                    </button>

                    <button
                      type="button"
                      className="btn"
                      onClick={triggerCancelConfirm}
                      disabled={paying}
                      style={{ flex: "0.7 1 110px", padding: "11px 16px", borderRadius: "999px", background: "#fef2f2", color: "#dc2626", border: "none", fontWeight: 600 }}
                    >
                      Batalkan
                    </button>
                  </div>
                )}

                {tx.status === "PAID" && returnUrl && (
                  isInternalReturn ? (
                    <Link className="btn btn-primary" to={backHref} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", width: "100%", marginTop: "16px", padding: "11px 16px", borderRadius: "999px", fontWeight: 600 }}>
                      <CheckCircleIcon size={16} /> Pembayaran Berhasil — Kembali ke Pesanan →
                    </Link>
                  ) : (
                    <a className="btn btn-primary" href={backHref} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", width: "100%", marginTop: "16px", padding: "11px 16px", borderRadius: "999px", fontWeight: 600 }}>
                      <CheckCircleIcon size={16} /> Pembayaran Berhasil — Kembali ke Pesanan →
                    </a>
                  )
                )}
              </div>

              {/* RIGHT COLUMN: Transaction Summary & Escrow Protection */}
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div className="glow-card">
                  <span style={{ fontSize: "0.72rem", fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Detail Transaksi
                  </span>

                  <div style={{ margin: "14px 0", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
                    <span style={{ fontSize: "0.76rem", color: "#64748b" }}>Kode Transaksi</span>
                    <div style={{ fontSize: "0.95rem", fontWeight: 650, color: "#0f172a", marginTop: "2px" }}>{tx.transaction_code}</div>
                  </div>

                  <div style={{ margin: "0 0 12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
                    <span style={{ fontSize: "0.76rem", color: "#64748b" }}>Deskripsi Pesanan</span>
                    <div style={{ fontSize: "0.875rem", fontWeight: 500, color: "#0f172a", marginTop: "2px", lineHeight: 1.45 }}>{tx.description || "-"}</div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0 0" }}>
                    <span style={{ fontSize: "0.88rem", fontWeight: 600, color: "#334155" }}>Total Bayar</span>
                    <strong style={{ fontSize: "1.3rem", fontWeight: 700, color: "#0284c7" }}>{rupiah(tx.amount)}</strong>
                  </div>

                  <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Status Tagihan</span>
                    <span className={`pill pill-${tx.status}`} style={{ fontWeight: 600 }}>{paymentStatusLabel(tx.status)}</span>
                  </div>
                </div>

                <div className="glow-card is-info">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0369a1", fontWeight: 650, fontSize: "0.9rem", marginBottom: "6px" }}>
                    <ShieldCheckIcon size={17} />
                    <span>Jaminan Sistem Rekening Bersama</span>
                  </div>
                  <p style={{ fontSize: "0.82rem", color: "#0c4a6e", margin: 0, lineHeight: 1.55 }}>
                    Dana Anda tidak langsung ditransfer ke penjual, melainkan ditahan di Rekening Bersama Tolongin. Dana baru diteruskan setelah Anda mengonfirmasi pekerjaan selesai.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmTone={confirmModal.confirmTone}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </Layout>
  );
}
