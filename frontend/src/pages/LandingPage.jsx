import { useState } from "react";
import Navbar        from "../components/Navbar";
import Hero          from "../components/Hero";
import Features      from "../components/Features";
import HowItWorks    from "../components/HowItWorks";
import Subjects      from "../components/Subjects";
import UploadSection from "../components/UploadSection";
import Footer        from "../components/Footer";
import UploadModal   from "../components/UploadModal";

export default function LandingPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div style={{ minHeight: "100vh", background: "white" }}>
      <Navbar onUploadClick={() => setModalOpen(true)} />
      <Hero    onGetStarted={() => setModalOpen(true)} />
      <Features />
      <HowItWorks />
      <Subjects />
      <UploadSection onUploadClick={() => setModalOpen(true)} />
      <Footer />

      <UploadModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
