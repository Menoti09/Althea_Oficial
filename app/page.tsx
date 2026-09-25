import type { Metadata } from "next";
import { Inter } from "next/font/google";
import LandingPage from "./landing-page";
import { getContaResumo } from "@/lib/planos/conta";

// Fonte da landing, escopada aqui via CSS var (--font-inter) em vez de no
// layout raiz — o dashboard usa Geist (app/layout.tsx) e nao deve herdar isso.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Althea — O melhor motor financeiro para clínicas lucrarem mais",
  description:
    "A Althea calcula a margem real de cada procedimento da sua clínica, com o custo da estrutura incluído. Para clínicas odontológicas e multiprofissionais.",
};

export default async function Page() {
  const conta = await getContaResumo();

  return (
    <div className={inter.variable}>
      <LandingPage conta={conta} />
    </div>
  );
}
