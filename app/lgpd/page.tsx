import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { getLocale } from "@/lib/i18n/server";
import styles from "@/app/page.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

const EMAIL = "strategyalthea@gmail.com";
const LEI_13709 = "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm";
const LEI_13853 = "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2019/lei/l13853.htm";
const ANPD = "https://www.gov.br/anpd";

export const metadata: Metadata = {
  title: "LGPD | Althea",
  description:
    "Como a Althea aplica a Lei Geral de Proteção de Dados aos dados das clínicas e dos pacientes.",
};

function Email() {
  return <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
}

function Externo({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** Arte do topo, no lugar da foto da página da FECAP: card navy da marca. */
function CardLei({ subtitulo }: { subtitulo: string }) {
  return (
    <div className={styles.lgpdCard} aria-hidden="true">
      <ShieldCheck className={styles.lgpdEscudo} strokeWidth={1.25} />
      <div>
        <p className={styles.lgpdSigla}>LGPD</p>
        <p className={styles.lgpdSub}>{subtitulo}</p>
      </div>
      <div className={styles.lgpdMarca}>
        {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa */}
        <img src="/logo-white.png" alt="" />
        <span>Althea</span>
      </div>
    </div>
  );
}

function ConteudoPT() {
  return (
    <>
      <div className={styles.lgpdTopo}>
        <CardLei subtitulo="Lei Geral de Proteção de Dados" />
        <div>
          <h1 className={styles.lgpdTitulo}>LGPD</h1>
          <p>
            A Lei Geral de Proteção de Dados (Lei 13.709/2018) mudou a forma como a privacidade das pessoas é
            tratada no Brasil. Ela cria regras únicas para que empresas de todos os segmentos, inclusive as de
            saúde, usem informações pessoais com segurança, transparência e respeito a quem é dono delas.
          </p>
          <p>
            Para a Althea, isso é central. O sistema guarda os números financeiros da clínica e os cadastros dos
            pacientes, e a lei trata dados de saúde com cuidado redobrado. Por isso, a proteção de dados faz
            parte da arquitetura do produto desde o primeiro dia, e não foi um ajuste feito depois.
          </p>
        </div>
      </div>

      <div className={styles.legal}>
        <p className={styles.lgpdIntro}>
          Para não haver confusão, a lei define o que são dados pessoais, separa os dados sensíveis (como os de
          saúde), que exigem cuidados ainda mais específicos, e vale tanto para registros em papel quanto
          digitais. Ela se aplica a qualquer empresa que trate dados de pessoas no Brasil, não importa onde
          fiquem a sede ou os servidores.
        </p>

        <h2>Como a Althea aplica a LGPD</h2>
        <ul>
          <li>
            <strong>Papéis claros.</strong> A clínica é a controladora dos dados dos pacientes: é ela quem decide o
            que cadastrar. A Althea atua como operadora e trata esses dados só para o sistema funcionar.
          </li>
          <li>
            <strong>Cada clínica só enxerga a si mesma.</strong> O isolamento é aplicado no próprio banco de dados
            (Row-Level Security), e não existe no sistema nenhuma chave de acesso que ignore essa regra.
          </li>
          <li>
            <strong>Acesso por perfil.</strong> O gestor escolhe quais módulos cada funcionário pode abrir.
            Custos, convênios, equipe e plano ficam só com o gestor.
          </li>
          <li>
            <strong>IA sem dado de paciente.</strong> A Ana, o chat da Althea, recebe apenas números agregados da
            clínica. Nome, CPF, telefone, e-mail e prontuário nunca são enviados.
          </li>
          <li>
            <strong>Segurança no dia a dia.</strong> Toda conexão usa HTTPS, as senhas nunca ficam em texto puro
            e o login vale só enquanto o navegador está aberto.
          </li>
          <li>
            <strong>Dados no Brasil.</strong> O banco de dados e o sistema rodam em servidores na região de São
            Paulo. Quando algum fornecedor processa dados fora do país, isso segue as garantias que a LGPD exige
            para transferência internacional.
          </li>
          <li>
            <strong>Sem venda de dados.</strong> A Althea não usa os dados das clínicas para marketing próprio e
            não os vende a terceiros, em nenhuma hipótese.
          </li>
        </ul>

        <h2>Seus direitos</h2>
        <p>
          A LGPD garante ao titular o direito de confirmar se seus dados são tratados, acessá-los, corrigi-los,
          pedir a exclusão (salvo quando a lei exige guardá-los), a portabilidade e a revogação do
          consentimento. Pacientes devem fazer esses pedidos à clínica onde são atendidos. Para pedidos sobre a
          sua conta na Althea, escreva para <Email />.
        </p>
        <p>
          Os detalhes de quais dados coletamos, com quem compartilhamos e por quanto tempo guardamos estão na{" "}
          <Link href="/privacidade">Política de Privacidade</Link>.
        </p>

        <h2>Conheça a lei</h2>
        <ul className={styles.lgpdLeis}>
          <li>
            <Externo href={LEI_13709}>Lei 13.709/2018</Externo> (Lei Geral de Proteção de Dados)
          </li>
          <li>
            <Externo href={LEI_13853}>Lei 13.853/2019</Externo> (cria a Autoridade Nacional de Proteção de Dados)
          </li>
          <li>
            <Externo href={ANPD}>ANPD</Externo> (Autoridade Nacional de Proteção de Dados)
          </li>
        </ul>
      </div>
    </>
  );
}

function ConteudoEN() {
  return (
    <>
      <div className={styles.lgpdTopo}>
        <CardLei subtitulo="Brazil's General Data Protection Law" />
        <div>
          <h1 className={styles.lgpdTitulo}>LGPD</h1>
          <p>
            Brazil&apos;s General Data Protection Law (Law 13,709/2018, LGPD) changed how people&apos;s privacy is
            handled in the country. It sets common rules so that companies in every sector, healthcare
            included, use personal information safely, transparently and with respect for the people it
            belongs to.
          </p>
          <p>
            For Althea, this is central. The system stores the clinic&apos;s financial numbers and its patient
            records, and the law treats health data with extra care. That&apos;s why data protection has been
            part of the product&apos;s architecture from day one, not something added later.
          </p>
        </div>
      </div>

      <div className={styles.legal}>
        <p className={styles.lgpdIntro}>
          To avoid confusion, the law defines what personal data is, singles out sensitive data (such as health
          data) that requires even more specific care, and covers both paper and digital records. It applies to
          any company that processes data of people in Brazil, regardless of where its headquarters or servers
          are.
        </p>

        <h2>How Althea applies the LGPD</h2>
        <ul>
          <li>
            <strong>Clear roles.</strong> The clinic is the controller of its patients&apos; data: it decides what to
            register. Althea acts as the processor and handles that data only to run the system.
          </li>
          <li>
            <strong>Each clinic only sees itself.</strong> Isolation is enforced in the database itself (Row-Level
            Security), and the system has no access key that bypasses this rule.
          </li>
          <li>
            <strong>Role-based access.</strong> The manager chooses which modules each staff member can open.
            Costs, health insurers, team and plan stay with the manager only.
          </li>
          <li>
            <strong>AI without patient data.</strong> Ana, Althea&apos;s chat, only receives the clinic&apos;s
            aggregated numbers. Name, CPF, phone, email and records are never sent.
          </li>
          <li>
            <strong>Everyday security.</strong> Every connection uses HTTPS, passwords are never stored in plain
            text and the login only lasts while the browser is open.
          </li>
          <li>
            <strong>Data in Brazil.</strong> The database and the system run on servers in the São Paulo region.
            When a provider processes data outside the country, it follows the safeguards the LGPD requires for
            international transfers.
          </li>
          <li>
            <strong>No selling of data.</strong> Althea does not use clinics&apos; data for its own marketing and
            never sells it to third parties.
          </li>
        </ul>

        <h2>Your rights</h2>
        <p>
          The LGPD gives data subjects the right to confirm whether their data is processed, access it, correct
          it, request deletion (unless the law requires keeping it), portability and withdrawal of consent.
          Patients should make these requests to the clinic where they are treated. For requests about your
          Althea account, write to <Email />.
        </p>
        <p>
          Details on what data we collect, who we share it with and how long we keep it are in the{" "}
          <Link href="/privacidade">Privacy Policy</Link>.
        </p>

        <h2>Read the law</h2>
        <ul className={styles.lgpdLeis}>
          <li>
            <Externo href={LEI_13709}>Law 13,709/2018</Externo> (General Data Protection Law)
          </li>
          <li>
            <Externo href={LEI_13853}>Law 13,853/2019</Externo> (creates the National Data Protection Authority)
          </li>
          <li>
            <Externo href={ANPD}>ANPD</Externo> (National Data Protection Authority)
          </li>
        </ul>
      </div>
    </>
  );
}

export default function LgpdPage() {
  const locale = getLocale();

  return (
    <div className={inter.variable}>
      <div className={styles.siteRoot}>
        <SiteHeader />
        <div className={styles.wrap}>{locale === "en" ? <ConteudoEN /> : <ConteudoPT />}</div>
      </div>
    </div>
  );
}
