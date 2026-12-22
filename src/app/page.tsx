import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
// Sección oculta temporalmente por solicitud; mantener los componentes para reactivarlas cuando se requiera.
// import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { HowItWorksAltSection } from "@/components/home/HowItWorksAltSection";
import { BenefitsBentoSection } from "@/components/home/BenefitsBentoSection";
import { FeaturedWorkshopsSection } from "@/components/home/FeaturedWorkshopsSection";
// import { ServicesCatalogSection } from "@/components/home/ServicesCatalogSection";
// import { VerifiedRatingsSection } from "@/components/home/VerifiedRatingsSection";
import { FaqSection } from "@/components/home/FaqSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar variant="landing" />
      <main className="flex-1">
        <HeroSection />
        {/* <HowItWorksSection /> */}
        <HowItWorksAltSection />
        <BenefitsBentoSection />
        {/* <ServicesCatalogSection /> */}
        <FeaturedWorkshopsSection />
        {/* <VerifiedRatingsSection /> */}
        <FaqSection />
        <FinalCtaSection />
      </main>
      <Footer />
    </div>
  );
}
