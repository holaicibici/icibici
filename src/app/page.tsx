import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { BenefitsBentoSection } from "@/components/home/BenefitsBentoSection";
import { ServicesCatalogSection } from "@/components/home/ServicesCatalogSection";
// Sección oculta temporalmente por solicitud; mantener el componente para reactivarla cuando se requiera.
// import { VerifiedRatingsSection } from "@/components/home/VerifiedRatingsSection";
import { FaqSection } from "@/components/home/FaqSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <HowItWorksSection />
        <BenefitsBentoSection />
        <ServicesCatalogSection />
        {/* <VerifiedRatingsSection /> */}
        <FaqSection />
        <FinalCtaSection />
      </main>
      <Footer />
    </div>
  );
}
