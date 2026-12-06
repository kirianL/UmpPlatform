"use client";

import PageContainer from "@/components/public/PageContainer";
import { Tabs } from "@/components/public/Tabs";
import { PageHeader } from "@/components/ui/PageHeader";
import NewsCms from "@/components/web/NewsCms";
import PortfolioCms from "@/components/web/PortfolioCms";

export default function PaginaWebPage() {
  return (
    <PageContainer className="space-y-6">
      <PageHeader
        eyebrow="Sitio público"
        titulo="Página web"
        descripcion="Noticias y portafolio que se muestran en la landing."
      />

      <Tabs.Root defaultValue="noticias" className="flex w-full flex-col gap-6">
        <Tabs.List>
          <Tabs.Tab value="noticias">Noticias</Tabs.Tab>
          <Tabs.Tab value="portafolio">Portafolio</Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>

        <Tabs.Panel value="noticias">
          <NewsCms />
        </Tabs.Panel>
        <Tabs.Panel value="portafolio">
          <PortfolioCms />
        </Tabs.Panel>
      </Tabs.Root>
    </PageContainer>
  );
}
