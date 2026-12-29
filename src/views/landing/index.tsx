import CtaBanner from "@/features/landing/ui/CtaBanner";
import DemoCallout from "@/features/landing/ui/DemoCallout";
import Hero from "@/features/landing/ui/Hero";
import HowItWorks from "@/features/landing/ui/HowItWorks";
import LandingFooter from "@/features/landing/ui/LandingFooter";
import RealShares from "@/features/landing/ui/RealShares";
import WhyShareit from "@/features/landing/ui/WhyShareit";

/**
 * 서비스 소개 및 진입점을 담당하는 랜딩 페이지 컴포넌트
 */
export function LandingPage() {
  return (
    <main className="flex flex-col bg-white">
      <Hero />
      <HowItWorks />
      <WhyShareit />
      <RealShares />
      <CtaBanner />
      <DemoCallout />
      <LandingFooter />
    </main>
  );
}
