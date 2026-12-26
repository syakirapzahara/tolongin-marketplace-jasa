import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../../layouts/Layout.jsx";
import Alert from "../../components/Alert.jsx";
import PagePanel from "../../components/PagePanel.jsx";
import Loading from "../../components/Loading.jsx";
import ProtectedRoute from "../../components/ProtectedRoute.jsx";
import { api } from "../../services/api.js";
import { rupiah, orderTotal } from "../../utils/format.js";
import { ChatIcon } from "../../components/BellIcon.jsx";
import { ShieldCheckIcon } from "../../components/Icons.jsx";

function SewaForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.jasaShow(id).then((d) => {
      setData(d.data);
      setMeta(d.meta);
    });
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.jasaSewa(id, { catatan });
      nav(`/orders/${res.orderId}`, { state: { msg: "Pesanan terkirim! Tunggu penjual menerima, lalu kamu akan diminta bayar." } });
    } catch (err) {
      if (err.need === "ktp" || err.need === "contact") {
        setError("Verifikasi akun belum lengkap. Lengkapi email, HP, dan KTP dulu.");
        setTimeout(() => nav("/verify"), 2000);
      } else setError(err.message);
    }
  }

  if (!data) return <Loading />;

  const fee = Math.round(data.price * 0.05);
  const total = data.price + fee;

  if (meta?.is_owner) {
    return (
      <div className="flow-shell flow-shell-md">
        <PagePanel title="Tidak bisa pesan" backTo={`/jasa/${id}`}>
          <Alert type="warn">Ini jasa milik kamu sendiri. Kamu tidak bisa menyewa jasa yang kamu post.</Alert>
        </PagePanel>
      </div>
    );
  }

  if (meta?.has_active_request || meta?.has_pending_request) {
    return (
      <div className="flow-shell flow-shell-md">
        <PagePanel title="Pesanan sudah ada" backTo={`/jasa/${id}`}>
          <Alert type="warn">
            {meta.has_pending_request
              ? "Kamu sudah mengirim pesanan dan menunggu konfirmasi penjual."
              : "Kamu punya pesanan aktif untuk jasa ini."}
          </Alert>
          <div className="btn-row">
            {meta.active_order_id ? (
              <Link to={`/orders/${meta.active_order_id}`} className="btn btn-primary">Lihat Pesanan</Link>
            ) : (
              <Link to="/dashboard" className="btn btn-primary">Ke Beranda Saya</Link>
            )}
            <Link to={`/jasa/${id}/chat`} className="btn btn-chat">
              <ChatIcon size={15} /> Chat penjual
            </Link>
          </div>
        </PagePanel>
      </div>
    );
  }

  return (
    <div className="flow-shell">
      <div className="flow-head">
        <Link to={`/jasa/${id}`} className="back-link-sm">
          ← Kembali ke Detail Jasa
        </Link>
        <h1>Form Pengajuan Pesanan Jasa</h1>
        <p>{data.title}</p>
      </div>

      <Alert>{error}</Alert>

      <form onSubmit={submit}>
        <div className="flow-grid-wide">
          <div className="glow-card">
            <h3 style={{ fontSize: "1rem", fontWeight: 650, color: "#0f172a", margin: "0 0 8px" }}>
              Catatan & Instruksi Kebutuhan Proyek
            </h3>
            <p style={{ fontSize: "0.84rem", color: "#64748b", margin: "0 0 14px", lineHeight: 1.5 }}>
              Jelaskan secara rinci kebutuhan, referensi, atau instruksi khusus agar freelancer dapat langsung memproses pesanan Anda.
            </p>

            <div className="input-group">
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Saya membutuhkan desain poster ukuran A3 untuk acara seminar kampus, tema warna biru muda, materi tulisan lampirkan via chat..."
                rows={5}
                className="form-textarea"
                style={{ borderRadius: "14px", padding: "12px 14px" }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
              <button type="submit" className="btn btn-primary" style={{ flex: "1 1 200px", padding: "11px 20px", fontSize: "0.92rem", fontWeight: 600, borderRadius: "999px" }}>
                Kirim Pesanan Sekarang
              </button>
              <Link to={`/jasa/${id}`} className="btn" style={{ padding: "11px 20px", borderRadius: "999px", background: "#f1f5f9", color: "#475569", border: "none" }}>
                Batal
              </Link>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="glow-card">
              <h3 style={{ fontSize: "0.96rem", fontWeight: 650, color: "#0f172a", margin: "0 0 14px" }}>Ringkasan Biaya Escrow</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.875rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Harga Jasa</span>
                  <strong style={{ color: "#0f172a", fontWeight: 600 }}>{rupiah(data.price)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Biaya Layanan (5%)</span>
                  <strong style={{ color: "#0f172a", fontWeight: 600 }}>{rupiah(fee)}</strong>
                </div>
                <hr style={{ border: "none", borderTop: "1px dashed #e2e8f0", margin: "4px 0" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.02rem" }}>
                  <strong style={{ color: "#0f172a", fontWeight: 650 }}>Total Pembayaran</strong>
                  <strong style={{ color: "#0284c7", fontWeight: 700 }}>{rupiah(total)}</strong>
                </div>
              </div>
            </div>

            <div className="glow-card is-info">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0369a1", fontWeight: 650, fontSize: "0.9rem", marginBottom: "8px" }}>
                <ShieldCheckIcon size={17} />
                <span>Garansi Keamanan Escrow</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.81rem", color: "#0c4a6e", lineHeight: 1.55 }}>
                <li>Pesanan dikirim langsung ke penjual untuk ditinjau (maks 24 jam).</li>
                <li>Dana Anda <strong>ditahan aman oleh platform</strong> hingga Anda menyetujui hasil pekerjaan.</li>
                <li>Jika penjual menolak, Anda tidak dikenakan biaya apapun.</li>
              </ul>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function JasaSewaPage() {
  return (
    <Layout wide compact bgClass="app-jasa-bg">
      <ProtectedRoute>
        <SewaForm />
      </ProtectedRoute>
    </Layout>
  );
}
