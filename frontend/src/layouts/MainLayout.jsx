import BrandHeader from "../components/BrandHeader.jsx";

export default function MainLayout({ children }) {
  return (
    <div style={{ minHeight: "100vh", background: "#F7F5F0", color: "#1A241E" }}>
      <BrandHeader />
      <main style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 20px" }}>
        {children}
      </main>
    </div>
  );
}
