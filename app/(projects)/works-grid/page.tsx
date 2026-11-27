import { Metadata } from "next";
import InnerHeadline from "@/components/projects/works-grid/InnerHeadline";
import ProjectsGridX3Showcase from "@/components/projects/works-grid/ProjectsGridX3Showcase";
import WorksGridCTA from "@/components/projects/works-grid/WorksGridCTA";

export const metadata: Metadata = {
  title: "Projetos & Clientes | MindSite",
  description:
    "Sites, e-commerces e sistemas reais desenvolvidos pela MindSite para empresas que precisavam crescer com presença digital profissional.",
};

export default function WorksGridPage() {
  return (
    <div className="mxd-page-content inner-page-content">
      <InnerHeadline />
      <ProjectsGridX3Showcase />
      <WorksGridCTA />
    </div>
  );
}
