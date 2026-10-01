import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteHeader } from "@/components/site/site-header";
import { getLocale } from "@/lib/i18n/server";
import styles from "@/app/page.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

const EMAIL = "strategyalthea@gmail.com";
const WHATSAPP = "https://wa.me/5511943432082";

export const metadata: Metadata = {
  title: "Política de Privacidade | Althea",
  description:
    "Como a Althea coleta, usa e protege os dados da sua clínica e dos seus pacientes, em conformidade com a LGPD.",
};

function Email() {
  return <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
}

function Whatsapp() {
  return (
    <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
      WhatsApp
    </a>
  );
}

function PoliticaPT() {
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p>Última atualização: 1 de outubro de 2026.</p>

      <p>
        A Althea é um sistema de gestão financeira para clínicas de saúde. Esta política explica quais
        dados coletamos (da clínica que assina o sistema e dos pacientes cadastrados por ela), como usamos
        essas informações, com quem elas podem ser compartilhadas e quais direitos você tem sobre elas, em
        conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).
      </p>

      <h2>1. Quem trata os seus dados</h2>
      <p>
        A Althea é responsável pelo tratamento dos dados inseridos no sistema. Dúvidas, solicitações ou
        reclamações sobre privacidade podem ser enviadas para <Email /> ou pelo <Whatsapp />.
      </p>

      <h2>2. Quais dados coletamos</h2>
      <p><strong>Da clínica e de quem se cadastra:</strong> nome, e-mail, telefone, CPF ou CNPJ, senha (armazenada de forma criptografada, nunca em texto puro) e o regime tributário informado no onboarding. O CPF ou CNPJ é usado para identificar a clínica e emitir a cobrança da assinatura; o telefone, para contato sobre a conta.</p>
      <p><strong>Dos pacientes cadastrados pela clínica:</strong> nome, CPF, telefone, e-mail, data de nascimento, profissão e convênio, além dos registros que a própria clínica cria no sistema: orçamentos, débitos, tratamentos e documentos (contrato, termo de consentimento, receituário, atestado).</p>
      <p><strong>Dados financeiros e operacionais da clínica:</strong> lançamentos de receita e despesa, procedimentos e seus custos, convênios e valores pagos por eles, agendamentos e leads do CRM.</p>
      <p>A Althea não coleta esses dados para fins próprios de marketing nem os vende a terceiros sob nenhuma hipótese.</p>

      <h2>3. Para que usamos esses dados</h2>
      <ul>
        <li>Operar as funcionalidades do sistema: dashboard, financeiro, agenda, prontuário de pacientes, CRM, relatórios e painel tributário.</li>
        <li>Calcular métricas próprias da clínica (custo real por procedimento, margem, previsão de caixa e alertas do Radar de Vazamentos), sempre a partir dos dados que a própria clínica inseriu.</li>
        <li>Responder perguntas no chat com IA sobre os números da própria clínica (ver seção 4 sobre como isso funciona).</li>
        <li>Comunicar sobre a conta: confirmação de e-mail, recuperação de senha e avisos sobre o plano/trial.</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <p>A Althea funciona sobre serviços de infraestrutura de terceiros, que processam os dados em nosso nome, sob contrato, e nunca têm autorização para usá-los para fins próprios:</p>
      <ul>
        <li><strong>Supabase</strong>: hospeda o banco de dados e a autenticação. O isolamento entre clínicas é aplicado no próprio banco (Row-Level Security), não só na aplicação: nenhuma clínica consegue, por construção, ler dado de outra.</li>
        <li><strong>Vercel</strong>: hospeda a aplicação web.</li>
        <li><strong>Groq</strong>: processa as perguntas feitas ao chat de IA. Só recebe dados agregados da clínica (resumo financeiro, custo por procedimento, alertas), <strong>nunca dado identificável de paciente</strong> (nome, CPF, telefone, e-mail ou prontuário não são enviados a essa API).</li>
      </ul>
      <p>Esses provedores podem processar dados em servidores fora do Brasil. Nesses casos, o tratamento segue as garantias exigidas pela LGPD para transferência internacional de dados.</p>

      <h2>5. Como protegemos os dados</h2>
      <ul>
        <li>Toda comunicação com o sistema é feita por HTTPS.</li>
        <li>O isolamento entre clínicas é garantido por Row-Level Security no banco de dados: cada usuário só enxerga linhas da própria clínica, independentemente de qualquer regra da aplicação.</li>
        <li>Não existe, no código da Althea, nenhuma chave de acesso privilegiado que ignore essas regras de permissão.</li>
        <li>Senhas nunca são armazenadas em texto puro.</li>
      </ul>

      <h2>6. Seus direitos como titular de dados</h2>
      <p>Nos termos da LGPD, você pode solicitar a qualquer momento:</p>
      <ul>
        <li>Confirmação de que tratamos seus dados, e acesso a eles.</li>
        <li>Correção de dados incompletos, inexatos ou desatualizados.</li>
        <li>Exclusão dos dados, exceto quando houver obrigação legal de retenção.</li>
        <li>Portabilidade dos dados a outro fornecedor.</li>
        <li>Revogação do consentimento, quando aplicável.</li>
      </ul>
      <p>
        Pacientes cujos dados são cadastrados por uma clínica cliente da Althea devem solicitar essas
        mudanças diretamente à clínica, que é quem decide o que cadastrar no sistema; a Althea atua como
        operadora desses dados a pedido da clínica. Para solicitações relacionadas à sua própria conta de
        acesso ao sistema, escreva para <Email />.
      </p>

      <h2>7. Retenção e exclusão</h2>
      <p>
        Mantemos os dados enquanto a conta estiver ativa. Ao encerrar a assinatura, a clínica pode solicitar
        a exclusão definitiva dos seus dados e dos dados dos pacientes cadastrados, respeitados eventuais
        prazos de guarda exigidos por lei.
      </p>

      <h2>8. Cookies</h2>
      <p>
        Usamos apenas cookies essenciais ao funcionamento do sistema, para manter sua sessão de login
        ativa e lembrar o idioma escolhido. Não usamos cookies de rastreamento publicitário.
      </p>

      <h2>9. Alterações desta política</h2>
      <p>
        Podemos atualizar esta política conforme o produto evolui. Mudanças relevantes serão comunicadas
        por e-mail ou por aviso dentro do sistema.
      </p>

      <h2>10. Contato</h2>
      <p>
        Dúvidas sobre esta política ou sobre o tratamento dos seus dados: <Email /> ou <Whatsapp />.
      </p>
    </>
  );
}

function PoliticaEN() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>Last updated: October 1, 2026.</p>

      <p>
        Althea is a financial management system for healthcare clinics. This policy explains what data we
        collect (from the clinic that subscribes and from the patients it registers), how we use that
        information, who it may be shared with, and what rights you have over it, in accordance with
        Brazil&apos;s General Data Protection Law (Law 13,709/2018, LGPD).
      </p>

      <h2>1. Who processes your data</h2>
      <p>
        Althea is responsible for processing the data entered into the system. Privacy questions, requests
        or complaints can be sent to <Email /> or via <Whatsapp />.
      </p>

      <h2>2. What data we collect</h2>
      <p><strong>From the clinic and whoever signs up:</strong> name, email, phone, CPF or CNPJ (Brazilian tax ID), password (stored encrypted, never in plain text) and the tax regime provided during onboarding. The CPF or CNPJ is used to identify the clinic and issue the subscription billing; the phone, for account-related contact.</p>
      <p><strong>From patients registered by the clinic:</strong> name, CPF, phone, email, date of birth, occupation and health insurance, plus the records the clinic itself creates in the system: quotes, outstanding balances, treatments and documents (contract, consent form, prescription, medical certificate).</p>
      <p><strong>The clinic&apos;s financial and operational data:</strong> revenue and expense entries, procedures and their costs, health insurers and the amounts they pay, appointments and CRM leads.</p>
      <p>Althea does not collect this data for its own marketing purposes and never sells it to third parties under any circumstances.</p>

      <h2>3. What we use this data for</h2>
      <ul>
        <li>Running the system&apos;s features: dashboard, finance, scheduling, patient records, CRM, reports and tax panel.</li>
        <li>Calculating the clinic&apos;s own metrics (real cost per procedure, margin, cash forecast and Leak Radar alerts), always based on data the clinic itself entered.</li>
        <li>Answering questions in the AI chat about the clinic&apos;s own numbers (see section 4 for how this works).</li>
        <li>Account communications: email confirmation, password recovery and plan/trial notices.</li>
      </ul>

      <h2>4. Who we share it with</h2>
      <p>Althea runs on third-party infrastructure services that process data on our behalf, under contract, and are never authorized to use it for their own purposes:</p>
      <ul>
        <li><strong>Supabase</strong>: hosts the database and authentication. Isolation between clinics is enforced in the database itself (Row-Level Security), not only in the application: by design, no clinic can read another clinic&apos;s data.</li>
        <li><strong>Vercel</strong>: hosts the web application.</li>
        <li><strong>Groq</strong>: processes questions asked in the AI chat. It only receives the clinic&apos;s aggregated data (financial summary, cost per procedure, alerts), <strong>never identifiable patient data</strong> (name, CPF, phone, email or records are not sent to this API).</li>
      </ul>
      <p>These providers may process data on servers outside Brazil. In those cases, processing follows the safeguards required by the LGPD for international data transfers.</p>

      <h2>5. How we protect data</h2>
      <ul>
        <li>All communication with the system uses HTTPS.</li>
        <li>Isolation between clinics is guaranteed by Row-Level Security in the database: each user only sees rows belonging to their own clinic, regardless of any application rule.</li>
        <li>Althea&apos;s code contains no privileged access key that bypasses these permission rules.</li>
        <li>Passwords are never stored in plain text.</li>
      </ul>

      <h2>6. Your rights as a data subject</h2>
      <p>Under the LGPD, you may request at any time:</p>
      <ul>
        <li>Confirmation that we process your data, and access to it.</li>
        <li>Correction of incomplete, inaccurate or outdated data.</li>
        <li>Deletion of data, except where there is a legal retention obligation.</li>
        <li>Portability of data to another provider.</li>
        <li>Withdrawal of consent, where applicable.</li>
      </ul>
      <p>
        Patients whose data is registered by an Althea client clinic should request these changes directly
        from the clinic, which decides what to register in the system; Althea acts as the processor of that
        data on the clinic&apos;s behalf. For requests about your own system account, write to <Email />.
      </p>

      <h2>7. Retention and deletion</h2>
      <p>
        We keep data while the account is active. When the subscription ends, the clinic may request the
        permanent deletion of its data and of its registered patients&apos; data, subject to any retention
        periods required by law.
      </p>

      <h2>8. Cookies</h2>
      <p>
        We only use cookies essential to the system, to keep your login session active and remember your
        chosen language. We do not use advertising tracking cookies.
      </p>

      <h2>9. Changes to this policy</h2>
      <p>
        We may update this policy as the product evolves. Relevant changes will be communicated by email or
        by a notice inside the system.
      </p>

      <h2>10. Contact</h2>
      <p>
        Questions about this policy or how your data is processed: <Email /> or <Whatsapp />.
      </p>
    </>
  );
}

export default function PrivacidadePage() {
  const locale = getLocale();

  return (
    <div className={inter.variable}>
      <div className={styles.siteRoot}>
        <SiteHeader />
        <div className={styles.wrap}>
          <div className={styles.legal}>{locale === "en" ? <PoliticaEN /> : <PoliticaPT />}</div>
        </div>
      </div>
    </div>
  );
}
