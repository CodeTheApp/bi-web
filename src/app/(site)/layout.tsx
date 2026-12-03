import "@/styles/site.css";
import "@/styles/shop.css";
import { connection } from "next/server";
import { Footer, WhatsAppButton } from "@/widgets/site-footer";
import { SmoothScroll } from "@/shared/ui/motion/SmoothScroll";
import { Nav } from "@/widgets/site-header";
import { ShopLayers, ShopProvider } from "@/features/shopping";
import { SiteAnalyticsTracker } from "@/features/site-analytics/ui/SiteAnalyticsTracker";
import { demoAllowed } from "@/server/admin/repo";
import { getContent } from "@/server/content";

// Marca, antes da pintura, que há JavaScript e se a pessoa pediu menos movimento.
const boot = `(function(){var d=document.documentElement;d.classList.remove('no-js');try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduced')}catch(e){}})()`;

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  // No demo, as páginas publicadas e os produtos mudam durante a execução do servidor.
  if (demoAllowed()) await connection();
  const { settings, projects } = await getContent();
  const storefrontEnabled = settings.store?.storefrontEnabled === true;
  const site = (
    <>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      <Nav settings={settings} storefrontEnabled={storefrontEnabled} />
      {children}
      <Footer
        settings={settings}
        projects={projects}
        storefrontEnabled={storefrontEnabled}
      />
      <WhatsAppButton settings={settings} />
      {storefrontEnabled && <ShopLayers />}
      <SmoothScroll />
      <SiteAnalyticsTracker />
    </>
  );
  return storefrontEnabled ? (
    <ShopProvider storePreferences={settings.store}>{site}</ShopProvider>
  ) : site;
}
