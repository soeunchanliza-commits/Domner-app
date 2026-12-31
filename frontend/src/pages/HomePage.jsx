import useApiHealth from "../hooks/useApiHealth.js";

export default function HomePage() {
  const { loading, healthy } = useApiHealth();

  return (
    <section>
      <h1 style={{ color: "#173D2D", fontSize: 32, marginBottom: 12 }}>
        Discover Cambodia
      </h1>
      <p style={{ maxWidth: 640, lineHeight: 1.6, marginBottom: 16 }}>
        This folder follows the separated React (Vite) frontend layout. The
        active DOMNER application runs from the root <code>src/</code> directory
        and connects to the Express backend and PostgreSQL database.
      </p>
      <p style={{ fontSize: 13, color: "#556159" }}>
        API status: {loading ? "Checking..." : healthy ? "Ready" : "Unavailable"}
      </p>
    </section>
  );
}
