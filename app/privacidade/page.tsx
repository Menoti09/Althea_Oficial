import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import styles from "@/app/page.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

const EMAIL = "strategyalthea@gmail.com";
const WHATSAPP = "https://wa.me/5511943432082";

export const metadata: Metadata = {
  title: "Política de Privacidade — Althea",
  description:
    "Como a Althea coleta, usa e protege os dados da sua clínica e dos seus pacientes, em conformidade com a LGPD.",
};

export default function PrivacidadePage() {
  return (
    <div className={inter.variable}>
      <div className={styles.siteRoot}>
        <div className={styles.wrap}>
          <nav>
            <Link href="/">
              <Logo variant="navy" />
            </Link>
            <div className={styles["nav-right"]}>
              <Link href="/login" style={{ fontSize: "14.5px", fontWeight: 500, color: "var(--ink-soft)" }}>
                Entrar
              </Link>
              <Link href="/cadastro" className={styles.btn}>
                Criar conta
              </Link>
            </div>
          </nav>
        </div>

        <div className={styles.wrap}>
          <div className={styles.legal}>
            <h1>Política de Privacidade</h1>
            <p>Última atualização: 24 de setembro de 2026.</p>

            <p>
              A Althea é um sistema de gestão financeira para clínicas de saúde. Esta
              política explica quais dados coletamos — da clínica que assina o sistema e
              dos pacientes cadastrados por ela — como usamos essas informações, com quem
              elas podem ser compartilhadas e quais direitos você tem sobre elas, em
              conformidade com a Lei Geral de Proteção de Dados (Lei 13.709/2018 — LGPD).
            </p>

            <h2>1. Quem trata os seus dados</h2>
            <p>
              A Althea é responsável pelo tratamento dos dados inseridos no sistema.
              Dúvidas, solicitações ou reclamações sobre privacidade podem ser enviadas
              para <a href={`mailto:${EMAIL}`}>{EMAIL}</a> ou pelo{" "}
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>.
            </p>

            <h2>2. Quais dados coletamos</h2>
            <p><strong>Da clínica e de quem se cadastra:</strong> nome, e-mail, senha (armazenada de forma criptografada, nunca em texto puro), CNPJ e regime tributário informados no onboarding.</p>
            <p><strong>Dos pacientes cadastrados pela clínica:</strong> nome, CPF, telefone, e-mail, data de nascimento e convênio, além dos registros que a própria clínica cria no sistema — orçamentos, débitos, tratamentos e documentos (contrato, termo de consentimento, receituário, atestado).</p>
            <p><strong>Dados financeiros e operacionais da clínica:</strong> lançamentos de receita e despesa, procedimentos e seus custos, agendamentos e leads do CRM.</p>
            <p>A Althea não coleta esses dados para fins próprios de marketing nem os vende a terceiros sob nenhuma hipótese.</p>

            <h2>3. Para que usamos esses dados</h2>
            <ul>
              <li>Operar as funcionalidades do sistema: dashboard, financeiro, agenda, prontuário de pacientes, CRM, relatórios e painel tributário.</li>
              <li>Calcular métricas próprias da clínica — custo real por procedimento, margem, previsão de caixa e alertas do Radar de Vazamentos — sempre a partir dos dados que a própria clínica inseriu.</li>
              <li>Responder perguntas no chat com IA sobre os números da própria clínica (ver seção 4 sobre como isso funciona).</li>
              <li>Comunicar sobre a conta: confirmação de e-mail, recuperação de senha e avisos sobre o plano/trial.</li>
            </ul>

            <h2>4. Com quem compartilhamos</h2>
            <p>A Althea funciona sobre serviços de infraestrutura de terceiros, que processam os dados em nosso nome, sob contrato, e nunca têm autorização para usá-los para fins próprios:</p>
            <ul>
              <li><strong>Supabase</strong> — hospeda o banco de dados e a autenticação. O isolamento entre clínicas é aplicado no próprio banco (Row-Level Security), não só na aplicação: nenhuma clínica consegue, por construção, ler dado de outra.</li>
              <li><strong>Vercel</strong> — hospeda a aplicação web.</li>
              <li><strong>Groq</strong> — processa as perguntas feitas ao chat de IA. Só recebe dados agregados da clínica (resumo financeiro, custo por procedimento, alertas) — <strong>nunca dado identificável de paciente</strong> (nome, CPF, telefone, e-mail ou prontuário não são enviados a essa API).</li>
            </ul>
            <p>Esses provedores podem processar dados em servidores fora do Brasil. Nesses casos, o tratamento segue as garantias exigidas pela LGPD para transferência internacional de dados.</p>

            <h2>5. Como protegemos os dados</h2>
            <ul>
              <li>Toda comunicação com o sistema é feita por HTTPS.</li>
              <li>O isolamento entre clínicas é garantido por Row-Level Security no banco de dados — cada usuário só enxerga linhas da própria clínica, independentemente de qualquer regra da aplicação.</li>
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
              Pacientes cujos dados são cadastrados por uma clínica cliente da Althea devem
              solicitar essas mudanças diretamente à clínica, que é quem decide o que
              cadastrar no sistema; a Althea atua como operadora desses dados a pedido da
              clínica. Para solicitações relacionadas à sua própria conta de acesso ao
              sistema, escreva para <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
            </p>

            <h2>7. Retenção e exclusão</h2>
            <p>
              Mantemos os dados enquanto a conta estiver ativa. Ao encerrar a assinatura,
              a clínica pode solicitar a exclusão definitiva dos seus dados e dos dados dos
              pacientes cadastrados, respeitados eventuais prazos de guarda exigidos por lei.
            </p>

            <h2>8. Cookies</h2>
            <p>
              Usamos apenas cookies essenciais ao funcionamento do sistema — para manter
              sua sessão de login ativa. Não usamos cookies de rastreamento publicitário.
            </p>

            <h2>9. Alterações desta política</h2>
            <p>
              Podemos atualizar esta política conforme o produto evolui. Mudanças
              relevantes serão comunicadas por e-mail ou por aviso dentro do sistema.
            </p>

            <h2>10. Contato</h2>
            <p>
              Dúvidas sobre esta política ou sobre o tratamento dos seus dados:{" "}
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a> ou{" "}
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>.
            </p>
          </div>
        </div>

        <footer>
          <div className={styles.wrap}>
            <div className={styles["foot-bottom"]}>© {new Date().getFullYear()} Althea. Todos os direitos reservados.</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
