# CLAUDE.md — Althea

Arquivo de contexto de sessão. Leia isso antes de qualquer tarefa.

---

## O que é a Althea

SaaS B2B de **inteligência financeira operacional** para clínicas de saúde multiprofissionais no Brasil.

Não é: substituto de contador, sistema tributário, mais um sistema de agenda, ERP.

É: a camada que conecta dado de atendimento com dado financeiro em tempo real — o espaço que existe entre o sistema de agenda e o contador, e que nenhum dos dois ocupa hoje.

---

## O Cliente

- Dentista, fisioterapeuta, psicólogo ou médico com clínica própria de 1 a 5 profissionais
- CNPJ ativo — **Simples Nacional ou Lucro Presumido** (não MEI)
- Já tem contador, já tem sistema de agenda
- Não tem nada que resolva o meio: gestão financeira do dia a dia
- Faturamento entre R$15.000 e R$120.000/mês
- Dono que é também o principal produtor clínico — atende de manhã, tenta gerir de tarde

---

## A Dor que Resolvemos

**Dissociação entre operação e finanças.** O profissional sabe quantos pacientes atendeu. Não sabe se cada atendimento foi lucrativo.

Três manifestações concretas:
1. **Margem invisível** — não sabe o custo real de cada procedimento (hora + material + laboratório + overhead)
2. **Surpresa de caixa** — o saldo cai sem aviso, sem projeção baseada na agenda futura
3. **Crescimento cego** — faturamento sobe, lucro não acompanha, causa desconhecida

O produto precisa responder 3 perguntas em menos de 30 segundos:
- Estou lucrando de fato — ou só faturando?
- Onde estou perdendo dinheiro sem perceber?
- Posso fazer esse gasto agora — ou vou comprometer o caixa?

---

## Stack

```
Frontend:    Next.js 14 (App Router), TypeScript, TailwindCSS
Backend/DB:  Supabase — PostgreSQL + Auth + Storage + RLS
Deploy:      Vercel — funções em gru1 (São Paulo, vercel.json), mesma região do Supabase
             (sa-east-1). Antes rodavam em iad1 (EUA): cada consulta ia e voltava ~120 ms,
             e era a maior parte da lentidão ao trocar de módulo.
IA:          Groq API — openai/gpt-oss-120b (a chave desta conta não tem acesso a llama-3.3-70b-versatile; ver lib/ai/groq.ts)
```

---

## Estrutura do Projeto

```
/app
  /(auth)         → login, cadastro
  /(dashboard)    → área autenticada
    /dashboard    → visão geral + IA resumo mensal
    /financeiro   → receitas, despesas, fluxo de caixa
    /agenda       → agendamentos
    /pacientes    → prontuário eletrônico
    /crm          → gestão de leads e retenção
    /relatorios   → indicadores por período
/components       → componentes reutilizáveis
/lib              → utils, helpers, tipos
/api              → edge functions (proxy Groq, webhooks)
```

---

## Banco de Dados (Supabase) — atualizado em 2026-08-11

Estado atual de segurança/isolamento por tenant. **Qualquer trecho antigo de código ou anotação que diga "RLS desativada" ou "clinica_id = auth.uid()" está obsoleto** — foi um atalho temporário de MVP, já revertido.

- `clinicas` e `usuarios` estão populadas. `usuarios` é a tabela de vínculo usuário↔clínica: `id` = `auth.users.id`, `clinica_id` é FK real para `clinicas.id`.
- **RLS ativado e forçado** (`FORCE ROW LEVEL SECURITY`) nas 7 tabelas do produto, com 24 policies no total (`tenant_select`/`tenant_insert`/`tenant_update`/`tenant_delete` por tabela), todas restritas ao papel `authenticated`.
- Isolamento por tenant via função `public.user_clinica_ids()` (`SECURITY DEFINER`, lê `clinica_id` de `usuarios` para o usuário autenticado) — é essa função que as policies usam para decidir quais linhas cada usuário enxerga.
- FKs restauradas: as 5 tabelas de dado (`pacientes`, `agendamentos`, `lancamentos`, `procedimentos`, `leads`) referenciam `clinicas`; `usuarios` referencia `auth.users` e `clinicas`.
- Criar uma clínica nova só é possível via RPC `public.criar_clinica(nome, cnpj, regime)` — nunca inserir direto em `clinicas`.
- **`clinica_id` nunca é `auth.uid()`.** Todo insert que precisa de `clinica_id` deve usar `await getClinicaId()` de `lib/auth/get-clinica.ts`.
- **A `SUPABASE_SERVICE_ROLE_KEY` foi removida do projeto e revogada no Supabase.** Nunca reintroduzir essa chave em nenhum ambiente ou script — todo acesso da aplicação passa pela anon key + RLS.
- **Perfis de acesso (migration 022, 2026-10-05)** — ver seção "Equipe e perfis de acesso". Em
  cima das policies `tenant_*`, cada tabela de dado tem policies RESTRITIVAS `modulo_*` (AND):
  o funcionário só lê/grava o que os módulos dele precisam. Dono/admin passa em todas.
- As views `orcamentos_com_total` e `debitos_com_saldo` têm `security_invoker = true` (022).
  Sem isso, view criada pelo dono ignora o RLS e devolvia linhas de TODAS as clínicas.
  View nova: sempre criar com `with (security_invoker = true)`.

---

## Módulos: Núcleo vs Suporte

### NÚCLEO — onde o produto ganha

| Módulo | Status | Observação |
|--------|--------|------------|
| Radar de Vazamentos | Construído | Alertas reais no dashboard via Motor de Regras (`desvioComponenteCusto`) |
| Custo por Procedimento | **Construído e completo** | Form já captura material, laboratório, hora-profissional e duração (`components/procedimentos/new-procedimento-button.tsx`) — o gap antigo foi resolvido, overhead é derivado do custo fixo/horas úteis |
| Calculadora de Precificação | Construído | Depende do custo real (já disponível) |
| Previsão de Caixa | **Construído e com UI** | Cálculo em `lib/ai/get-ai-context-data.ts` (`previsao.saldoProjetado30Dias`), exibido em card no `/dashboard` (`components/dashboard/previsao-caixa.tsx`) |
| Consultoria | Construído (2026-10-05) | `/ia?modulo=consultoria`: cada alerta do Radar (e caixa projetado negativo) vira plano de ação com números da clínica — preço mínimo, preço pra margem saudável, quanto cortar de custo, quanto renegociar com o convênio, impacto nos últimos 90 dias. Determinístico (`lib/consultoria/plano-acao.ts`, com teste), passos estruturados e texto montado no idioma (`dashboard.consultoria.passo`). Plano Essencial. |

### SUPORTE — sustentam o núcleo

| Módulo | Status |
|--------|--------|
| Dashboard | Construído — inclui Radar de Alertas e Previsão de Caixa |
| Financeiro | Construído |
| Agenda | Construído — criar, editar (data/horário/paciente/procedimento/status/valor) e mudar status |
| Pacientes / Prontuário | Construído — abas de Orçamentos, Débitos, Tratamentos e Documentos com criação funcional |
| Marketing de relacionamento (ex-CRM, rota `/crm`) | Construído (2026-10-05) — 3 módulos, só no Profissional **pago** (fora do teste grátis desde 2026-10-15): **Clientes (RFM)** (`lib/relacionamento/rfm.ts`: notas 1–5 relativas à clínica, 7 grupos com ação recomendada, top 10 melhores e 10 de menor engajamento, atalho de WhatsApp), **Margem por procedimento** (`lib/relacionamento/margens.ts`: maiores/menores margens × volume de 90 dias, quadrantes Carros-chefe/Divulgue/Revise o preço/Avalie) e **Leads** (funil + conversão por canal, `lib/relacionamento/canais.ts`). Conversão de lead oferece criar paciente automaticamente. |
| Equipe e perfis de acesso | Construído (2026-10-05) — `/configuracoes?modulo=equipe`, só gestor. Ver seção "Equipe e perfis de acesso". |
| Relatórios | Construído |
| Painel Tributário | Construído (2026-09-22) — `/tributario`: regime, faturamento 12 meses (RBT12), e pra Simples Nacional uma estimativa de faixa/alíquota (Anexo III). Contexto fiscal, não substituição de contador — todo número estimado é rotulado como tal. |
| Chat com a Ana (IA) | A IA se chama **Ana** (decisão do Enzo, 2026-10-08: menu "Chat com Ana", cabeçalho "Ana", prompt se apresenta como Ana; avatar dela em `public/ana-avatar.webp` via `components/chat/ana-avatar.tsx`, no botão flutuante, nos cabeçalhos do chat e ao lado de cada resposta). Construído em dois pontos: widget flutuante em todo o dashboard (`components/chat/chat-widget.tsx`) e card embutido em `/ia` (`components/dashboard/ia-chat-card.tsx`) — ambos reaproveitam `components/chat/chat-panel.tsx` e chamam `/api/chat`, respondendo com dados agregados reais da clínica (via `getMotorContext`) |
| Tratamentos (paciente) | Construído — aba em Pacientes, campo "dente" só aparece se `clinicas.tipo` for `dental`/`both` |
| Documentos (paciente) | Construído — aba em Pacientes: Contrato, Termo de Consentimento, Receituário, Atestado (texto simples, sem template visual/assinatura digital) |
| Notas Fiscais | **Sem emissão real** — `/notas-fiscais`, sem integração com emissor de NF-e (NFe.io/eNotas/Focus). Chamou "Simulador de Nota Fiscal" de 2026-10-05 (feedback do supervisor) a 2026-10-08, quando o Enzo pediu o nome "Notas Fiscais" de volta. O aviso na tela e no modal continua: as notas não são emitidas e não têm validade fiscal. Emissão real é objetivo futuro (reforma tributária muda o processo, não vale integrar agora). |
| Página LGPD | Construída (2026-10-15) — `/lgpd`, no estilo da página da FECAP (card da lei + texto): o que é a LGPD, como a Althea aplica (papéis controladora/operadora, RLS, acesso por perfil, IA sem dado de paciente, dados em SP), direitos do titular e links das Leis 13.709/2018 e 13.853/2019 e da ANPD. PT/EN no próprio arquivo (como `/privacidade`), link no rodapé da landing. |
| Landing → sistema | A landing (`/`) tem "Entrar"/"Criar conta" e a seção de planos (`#planos`); cadastro → teste grátis de 30 dias → assinatura via Asaas em `/assinatura` (ver "Modelo de Negócio e Trial" e "Cobrança (Asaas)"). |

---

## Motor de Regras (substituindo IA externa para alertas)

O produto migrou de "IA via Groq analisa e aponta alerta" para um **motor determinístico**: regras fixas em `lib/motor/regras/*`, sem chamada a API externa, sem latência, auditável. É isso que a landing page (`/`) já anuncia ("motor financeiro determinístico... sem IA externa").

- `lib/motor/contexto.ts` — monta o `MotorContext` de uma clínica (procedimentos com custo, mix de recebimento, dados agregados)
- `lib/motor/executar.ts` — roda todas as regras registradas e junta os alertas
- `lib/motor/regras/margemNegativa.ts`, `desvioComponenteCusto.ts` — regras atuais, cada uma com teste (`*.test.ts`)
- `components/dashboard/alertas-motor.tsx` — UI no `/dashboard`, já conectada via `getClinicaId()` real

**Para adicionar uma regra nova:** criar em `lib/motor/regras/`, escrever teste, registrar no array `REGRAS` de `lib/motor/executar.ts` — nada mais precisa mudar pra ela aparecer no dashboard.

## IA via Groq

`app/api/ai/route.ts` (radar/resumo/previsão em JSON) foi **removido em 2026-09-22** — nunca teve UI conectada, e o Motor de Regras + o chat já cobrem esse espaço. `callGroqJSON` também foi removido de `lib/ai/groq.ts` por estar sem uso.

`app/api/chat/route.ts` é o único caminho de IA ativo hoje: alimenta o widget flutuante (`components/chat/chat-widget.tsx`) e o card embutido em `/ia` (`components/dashboard/ia-chat-card.tsx`), ambos via `components/chat/chat-panel.tsx`. O contexto que vai pro prompt é montado 100% no servidor via `getMotorContext(clinicaId)` mais agregados de orçamentos/débitos/pacientes/tratamentos (nunca a partir do que o client manda) — inclui custo detalhado por procedimento, resumo do mês, radar de categorias, previsão de caixa, mix de recebimento e os alertas ativos do Motor de Regras, além de um bloco fixo de "conhecimento do sistema" (o que cada módulo faz). **Nunca dado de paciente identificável.** Pode responder com benchmark geral de mercado quando perguntado, mas o prompt exige que isso seja rotulado como conhecimento geral, nunca como dado real da clínica. `lib/ai/groq.ts` usa o modelo `openai/gpt-oss-120b` com `reasoning_effort: "low"` (é um modelo de raciocínio — sem isso, o `message.content` final vem vazio, todo o budget de tokens é gasto no campo `reasoning`).

**Limite por minuto (2026-10-08):** a conta da Groq tem 8 mil tokens/min POR MODELO, e cada pergunta leva ~3-4 mil (prompt + dados da clínica) — a 3ª pergunta seguida dava 429 e o chat mostrava "não conseguiu responder agora". Agora: 429 no 120b → tenta `openai/gpt-oss-20b` (cota própria); os dois no limite → `/api/chat` responde 429 com `tenteEmSegundos` (do `retry-after`) e o `chat-panel` espera e reenvia uma vez sozinho (até 60 s). Teste em `lib/ai/groq.test.ts`. Solução de verdade quando tiver cliente: plano pago (Developer) da Groq, com limite bem maior.

---

## Design System

Atualizado em 2026-10-01: paleta "viva" + toques de liquid glass. Tokens em `app/globals.css`
(claro e escuro), classes de componente no mesmo arquivo.

```
Navy:   #003866  →  marca, menu lateral, hero
Green:  #10C98A  →  ações, sucesso, receita (texto verde: text-green-ink)
Red:    #E6265E  →  despesa / negativo (NÃO é cor de alerta)
Alert:  #E11428  →  só alertas do Radar e avisos críticos (escuro: #F23040)
Amber:  #D97000  →  atenção
Blue:   #2563EB  →  lucro, informação
```

- Superfícies: `glass-card` (card de vidro), `glass-tint` + `tint-green|red|blue|amber|alert`
  (card tingido com borda viva), `chip-tint` (ícone sólido com brilho), `hero-navy`
  (bloco navy com brilho), `aviso-critico` / `components/ui/aviso.tsx` (vermelho forte),
  `segmentado` + `segmento-ativo` (abas estilo iOS), `app-bg` (fundo da área logada).
- Modo escuro segue a referência navy (fundo #030b1f com brilhos azul/verde).
- Cores vivas, mas sem efeito de LED: nada de halo/glow colorido em volta de cards, ícones,
  botões ou linhas de gráfico (decisão do Enzo, 2026-10-01). Sombras são neutras.

## Navegação por módulos

`lib/navegacao.ts` é a fonte única: cada função do menu (IA, Financeiro, Clínica, Relatórios,
Configurações...) agrupa módulos. Módulo é rota própria (`/tributario`) ou visão dentro da
rota da função (`/financeiro?modulo=recebimentos`, lido com `moduloDaPagina`). O menu lateral
mostra os módulos da função ativa e `components/dashboard/modulo-tabs.tsx` mostra as abas no
topo. Filtros que mudam a URL usam `comModulo()` pra não perder o módulo. Menu, abas e
navegação inferior mostram só os módulos que o perfil pode abrir (`podeAcessar`).

## Equipe e perfis de acesso (2026-10-05)

- **Gestor** = `usuarios.role` owner/admin (quem assina): vê tudo. **Funcionário** = role
  `staff` + `usuarios.modulos` (chaves de `ChaveModulo`): vê só o que o gestor liberou.
  Configurações (custos, convênios, equipe, plano) nunca é liberável (`MODULOS_GESTOR`).
- Regra no app: `lib/permissoes.ts` (puro, com teste). No servidor: `getPerfil()`
  (`lib/auth/get-clinica.ts`, mesma consulta do `getClinicaId`) e `lib/auth/permissoes.ts`:
  `exigirModulo(...)` no topo de TODA página (layout não roda de novo entre páginas, por isso
  é por página), `semPermissao(...)` / `semPermissaoDeGestor()` em TODA server action e rota.
- Regra no banco (022): `user_acessa(text[])` e `user_e_gestor()` + policies restritivas
  `modulo_*` por tabela (leitura liberada pra quem precisa do dado, escrita só pra quem cuida
  dele). Automação: Agenda grava só lançamento com `agendamento_id`; Agenda/Pacientes avançam
  só lead com `paciente_id`. Trigger `proteger_campos_usuario` impede o funcionário de mudar o
  próprio role/modulos/clinica_id. `modulos_liberaveis()` precisa bater com
  `MODULOS_LIBERAVEIS` (teste em `lib/permissoes.test.ts` compara).
- Convite por e-mail, sem service role (refeito em 2026-10-06): o gestor chama
  `criar_convite` (e-mail + módulos) e `lib/equipe/enviar-convite.ts` dispara o e-mail pelo
  próprio Supabase Auth (`signInWithOtp` com `shouldCreateUser`, cliente sem cookies, metadata
  `convite_clinica`). E-mail sem conta recebe o template "Confirm signup" (trecho de convite em
  `supabase/templates/confirmar-cadastro.html`); e-mail com conta recebe o "Magic Link"
  (`supabase/templates/link-magico.html`). Os dois levam a `/auth/callback?...&next=/convite`:
  o clique confirma o e-mail e abre a sessão, e `/convite` pede nome + senha (a conta nasce
  com senha aleatória; `senha_definida` no metadata marca que já criou) e chama
  `aceitar_convite`. Link vencido → `/login?erro=convite_expirado`; o gestor tem "Reenviar
  e-mail" em Equipe. `/onboarding` manda pra `/convite` quem tem convite pendente (a não ser
  `?ignorarConvite=1`). Gestor edita acessos (`atualizar_acessos_membro`) e remove
  (`remover_membro`) em Equipe. Sem limite de funcionários por plano (por enquanto).
- Supabase (painel) pro convite: templates "Confirm signup" e "Magic Link" colados de
  `supabase/templates/`, assunto "Seu acesso à Althea", e "Email OTP Expiration" em 86400 s
  (24 h) pro link do convite não vencer em 1 hora.
- Conta que já tem clínica própria (migration 023, 2026-10-07): `/convite` mostra o convite
  pendente mesmo pra quem já tem vínculo. Se a clínica atual está vazia (sem lançamento,
  agendamento, paciente ou procedimento), sem outros membros e sem assinatura ativa,
  `aceitar_convite` move o vínculo pra clínica do gestor como `staff`; a clínica vazia fica
  no banco, sem ninguém. Clínica com dado recusa com `JA_TEM_CLINICA_COM_DADOS`.
- Funcionário não assina: `/assinar` mostra "fale com o gestor", `/assinatura` volta pro
  sistema e `registrar_assinatura_asaas` exige gestor.
- **Módulo novo**: entra em `lib/navegacao.ts`; se for liberável, também em
  `modulos_liberaveis()` (migration nova) e na policy das tabelas que ele lê/grava.
- Migration testada com PGlite (Postgres em memória): tabelas + RLS da 007, aplica a 022 e
  simula dono/funcionário/convidado/anônimo (63 checagens, role como enum e como text).

---

## Modelo de Negócio e Trial (implementado em 2026-09-23)

**3 planos**, definidos em `lib/planos/config.ts` (fonte única — reaproveitado em `/planos`, `/assinar` e nas telas de upsell):

| Plano | Preço/mês | O que inclui |
|-------|-----------|--------------|
| Grátis | R$ 0 (30 dias, sem cartão) | Nível Profissional **menos o Marketing de relacionamento** (decisão do Enzo, 2026-10-15) |
| Essencial | R$ 249 | Dashboard, Financeiro, Custo por Procedimento, Agenda, Pacientes, Radar de Alertas/Consultoria/Previsão de Caixa (Motor de Regras), Relatórios, Equipe com acesso por funcionário |
| Profissional | R$ 349 | Tudo do Essencial + Marketing de relacionamento (RFM, margens, leads com automação) + Painel Tributário + Notas Fiscais + Chat com a Ana (IA) |

**Como funciona o trial**: `clinicas.trial_termina_em` (setado em `criar_clinica`, `now() + 30 dias`) e `clinicas.plano_escolhido` (sinalizado na landing `/planos?plano=X` antes do cadastro, sobrevive ao redirect do e-mail via `user_metadata`, só passa a valer quando o trial acaba). Durante o trial **sem pagamento**, `planoEfetivo` é `"profissional"` — todo mundo vê o produto antes de decidir, **menos o Marketing de relacionamento**: `marketingLiberado` (em `getAssinaturaStatus`, regra em `lib/planos/acesso.ts`, com teste) só é true com o Profissional **pago** (`status_assinatura = 'ativa'`). No menu, os módulos com `semTeste` (`lib/navegacao.ts`) mantêm o selo "PRO" durante o teste, e `/crm` mostra o upsell com o aviso de que o teste não inclui o módulo. **Pagou, vale o plano pago na hora** (mesmo no meio do teste): `planoEfetivo` = `clinicas.plano_pago` quando `status_assinatura = 'ativa'` (migration 021). `plano_escolhido` é só intenção (o checkout grava via RPC que o usuário consegue chamar) — nunca libera módulo.

**Bloqueio pós-trial**: `lib/auth/get-clinica.ts#getAssinaturaStatus()` calcula `acessoLiberado` (trial ativo OU `status_assinatura = 'ativa'`) e `planoEfetivo`. O layout do dashboard (`app/(dashboard)/layout.tsx`) redireciona pra `/assinar` quando `!acessoLiberado`.

**Cobrança via Asaas** (ver seção "Cobrança (Asaas)"): `status_assinatura`/`plano_pago` só mudam pelo webhook (ou pelo plano B de sincronização), nunca pelo usuário. Sem `ASAAS_API_KEY`, o checkout cai no WhatsApp.

**Gate de módulos** (Marketing de relacionamento, Tributário, Notas Fiscais, chat com a Ana): item continua visível no menu lateral com selo "PRO" (`components/dashboard/sidebar.tsx`), mas o conteúdo é trocado por `components/planos/upsell-screen.tsx` quando `planoEfetivo === "essencial"` (no Marketing de relacionamento, quando `!marketingLiberado`, o que inclui o teste grátis). O chat é travado tanto na tela quanto na API (`app/api/chat/route.ts` recusa com 403) — sem isso, dava pra chamar a rota direto e usar a API paga de graça. IA (Radar + Previsão, que rodam local sem custo de API) continuam liberados no Essencial — só o chat (que gera custo por mensagem) é Profissional.

---

## Regras de Desenvolvimento

### Sempre
- TypeScript strict — sem `any`
- Componentes com responsabilidade única
- RLS (Row Level Security) ativo e forçado no Supabase — dado de clínica isolado por tenant via `public.user_clinica_ids()`
- `clinica_id` obtido com `await getClinicaId()` (`lib/auth/get-clinica.ts`) em todo insert/update que precisar dele
- Variáveis de ambiente para todas as chaves (Groq, Supabase, etc.) — nunca hardcoded
- Testar fluxo completo antes de marcar como feito
- Página nova: `await exigirModulo(...)`; server action nova: `semPermissao(...)`; tabela nova:
  policy restritiva `modulo_*` (padrão da 022); view nova: `security_invoker = true`
- Consulta que precisa de TODAS as linhas de um período (RFM, volume): `buscarTodas`
  (`lib/supabase/paginar.ts`) — o Supabase corta em 1000 linhas sem avisar

### Nunca
- Enviar dado de paciente ou financeiro identificável para a API Groq — apenas agregados
- Criar feature sem caso de uso claro mapeado na seção de dor
- Adicionar dependência sem verificar se já existe solução no projeto
- Usar `auth.uid()` como `clinica_id` — sempre `getClinicaId()`
- Reintroduzir a `SUPABASE_SERVICE_ROLE_KEY` no projeto (foi removida e revogada)

### Padrão de commits
```
feat: descrição do que foi adicionado
fix: descrição do que foi corrigido
refactor: descrição do que foi reorganizado
```

---

## Prioridade Atual

Atualizado em 2026-09-26 (noite). Site, domínio, e-mail e cobrança no ar — falta trocar a conta
do Asaas e o teste final como cliente.

```
0. ✅  Migration 022 (equipe e perfis de acesso) rodada em produção em 2026-10-06: 53 policies
       modulo_* e as views orcamentos_com_total/debitos_com_saldo com security_invoker=true
       (fechou o vazamento entre clínicas, inclusive pra quem não estava logado).
0b. 🔴 PARADO AQUI (2026-10-06, noite) — convite de equipe por e-mail já está no ar (commits
       4f8d4a2 e 42a49b5), mas falta:
       a) Token do Supabase pro Claude: o usuário cria em supabase.com/dashboard/account/tokens
          ("Claude notebook") e cola num assistente que o Claude abre (janela do PowerShell que
          grava a variável de ambiente de usuário SUPABASE_ACCESS_TOKEN, sem passar pelo chat).
          Vale por máquina: no PC, fazer de novo. Com ele, o Claude usa a Management API
          (api.supabase.com/v1: /projects, /projects/{ref}/database/query,
          /projects/{ref}/config/auth).
       b) Aplicar pela API os templates "Confirm signup" e "Magic Link" de supabase/templates/
          (assunto "Seu acesso à Althea") e mailer_otp_exp = 86400. Hoje o e-mail do convite
          ainda sai com o template antigo ("...cadastrar sua clínica").
       c) Diagnosticar a subconta de teste que caiu em "Vamos configurar sua clínica": ver
          convites/usuarios/auth.users. Se ela criou uma clínica separada (vazia) pelo fluxo
          antigo, apagar essa clínica COM CONFIRMAÇÃO do usuário e aceitar o convite certo.
       d) Testar de novo o fluxo completo (e-mail → criar senha → só módulos liberados).
       GitHub já está autorizado no notebook: o Claude faz commit e push sozinho.
       e) ✅ (2026-10-07) Migration 023 rodada em produção. Item c resolvido: a subconta
          de teste menotienzo8@gmail.com é staff da Clínica Sorriso (a clínica com dados,
          gestor enzomenoti08@gmail.com) e entra direto no dashboard dela, só com os módulos
          liberados. Fluxo completo testado pelo Enzo. Pra demonstrar equipe, convidar
          sempre a partir da Clínica Sorriso (as outras clínicas de teste estão vazias).
          ✅ Item b também (2026-10-07): templates novos (nome da clínica + do gestor via
          .Data.convite_gestor, passo a passo, visual navy) colados no Supabase, e Email OTP
          Expiration = 86400. O Supabase mostra o aviso "OTP expiry exceeds recommended
          threshold": decisão consciente (link de convite não vencer em 1 h); se baixar,
          trocar o "24 horas" do texto dos dois templates.
1. 🔴  Asaas — trocar pra conta nova (decisão do usuário, 2026-09-26). Conta atual é a do pai do
       Enzo; a nova é a do integrante Gustavo Kenzo Ukon, EM ANÁLISE no Asaas desde 2026-10-08 —
       não trocar nada antes da aprovação (a conta do pai segue valendo). Ordem na conta antiga:
       desligar o webhook ANTES de estornar/remover assinatura (senão o aviso cancela a clínica).
       Limpar asaas_customer_id/asaas_subscription_id das clínicas da conta antiga (o checkout
       reaproveita o customer id e daria erro na conta nova) sem bloquear a Clínica Sorriso. Na conta nova: chave Pix
       (sem ela a fatura não oferece Pix), chave de API de produção, webhook
       https://www.altheastrategy.com.br/api/webhooks/asaas (eventos de Cobranças + Assinaturas,
       fila ativa) com token novo. Vercel (Production): ASAAS_API_KEY + ASAAS_WEBHOOK_TOKEN →
       Redeploy. Supabase: upsert do token em private.config. SQL de reset das clínicas com ids
       da conta antiga. Conta antiga: estornar o Pix de teste, remover a assinatura, desligar o
       webhook.
2. ✅  althea-oficial.vercel.app redireciona 308 pro www (2026-09-27, mantém o caminho);
       webhook do Asaas (conta atual) trocado pro www antes disso.
3. 🟡  Teste final como cliente (computador e celular): cadastro → e-mail → onboarding →
       procedimentos/pacientes/agenda → Radar → assinar com Pix → módulos do plano; PT/EN e
       modo escuro.
4. 🟢  Depois do lançamento: aviso por e-mail de lead novo (dá pra usar o Resend), emissor de
       NF-e (Notas Fiscais é mock), revisão jurídica de /privacidade, trava de trial repetido
       por CNPJ, troca de plano com valor proporcional.
```

**Feito em 2026-09-26:**
- Domínio https://www.altheastrategy.com.br no ar (Registro.br modo avançado: A @ →
  216.198.79.1, CNAME www → a2eb48827acced3a.vercel-dns-017.com; apex → www 308).
- E-mail: Resend verificado (sa-east-1; DKIM `resend._domainkey`, CNAME `rsend`/`send`, DMARC
  `p=none`), SMTP custom no Supabase (smtp.resend.com:465, user `resend`, remetente
  nao-responda@altheastrategy.com.br), templates PT de `supabase/templates/` colados, Site URL
  = www. Confirmação chegando (1º envio caiu no lixo do iCloud → aviso de spam nas telas).
- Cobrança: Pix real testado e liberado; migration 021 (plano_pago) rodada; acesso segue o
  plano pago mesmo no teste.

**Feito em 2026-09-24:**
- Migrations 014, 018 e 019 rodadas em produção (confirmado pelo usuário/print). 018
  ganhou `add column if not exists created_at` em clinicas (tabela criada no Studio).
- **Convênios** (migration 019): `convenios` (nome, prazo_recebimento_dias) e
  `convenio_precos` (valor que cada convênio paga por procedimento). Convênio muda a
  RECEITA, não o custo. Cadastro em Configurações (com custo real e margem ao lado de cada
  valor); paciente escolhe convênio (`pacientes.convenio_id`, null = particular) e ganhou
  `profissao`; Agenda preenche o valor com o preço do convênio do paciente
  (`precoParaPaciente` em types/agendamento.ts); regra `margemNegativaConvenio` no Motor.
- **Regra `margemBaixa`** no Motor: amarelo entre 10% e 30% de margem bruta, vermelho
  (crítica) abaixo de 10% — mesmos limites da cor da tabela de Procedimentos, fonte única
  em `lib/procedimentos/margem.ts`. Antes o Radar ficava calado com procedimento amarelo.
- **Planos no site**: seção `#planos` dentro da landing (`components/site/pricing-cards.tsx`,
  reusado em /planos); "Criar conta" e o CTA do hero levam pra ela; /cadastro mostra e
  deixa trocar o plano (Decidir depois / Essencial / Profissional).
- **Mobile do sistema**: abaixo de `md`, sidebar vira barra no topo + navegação inferior
  (Dashboard/Agenda/Pacientes/Financeiro/Mais) + menu em gaveta. Modais rolam.
- **PT/EN em tudo** (site, auth, sistema): ver seção "Internacionalização" abaixo.

## Cobrança (Asaas)

- Fluxo: todo "Assinar"/"Fazer upgrade" leva pra `/assinatura?plano=X` (fora do layout do
  dashboard, pra quem está bloqueado conseguir pagar). Pede CPF/CNPJ (o Asaas exige),
  `app/assinatura/actions.ts#iniciarAssinatura` cria cliente + assinatura mensal com
  `billingType: UNDEFINED` (a pessoa escolhe Pix/boleto/cartão na fatura) e abre a fatura.
  Em trial, a 1ª cobrança vence no fim do teste. Troca de plano remove a assinatura antiga.
- `externalReference` da assinatura = `<clinicaId>|<plano>` — é o que o webhook usa.
- Webhook `app/api/webhooks/asaas/route.ts`: valida header `asaas-access-token`
  (= `ASAAS_WEBHOOK_TOKEN`), reconsulta pagamento/assinatura na API do Asaas (nunca confia
  no corpo) e grava via RPC `asaas_atualizar_status` (exige o mesmo token, guardado em
  `private.config`). PAYMENT_CONFIRMED/RECEIVED → `ativa`; PAYMENT_OVERDUE → `inadimplente`
  (bloqueia); estorno/chargeback → `cancelada`; SUBSCRIPTION_INACTIVATED/DELETED →
  `cancelada`. A situação sai de `situacaoDasCobrancas()` (lib/asaas/client.ts, com teste):
  vale a cobrança mais recente que já teve desfecho — aviso repetido ou fora de ordem dá o
  mesmo resultado. Atraso/cancelamento só valem pra assinatura atual da clínica.
- Troca de plano de quem já paga: a 1ª fatura do plano novo vence na data da próxima
  cobrança da assinatura atual; o plano novo só vale quando ela é paga (`plano_pago`). A
  assinatura antiga só é removida DEPOIS de a clínica apontar pra nova (senão o aviso de
  remoção cancelava a clínica).
- **Plano B do webhook** (`lib/asaas/sincronizar.ts`): `getAssinaturaStatus()` consulta o
  Asaas direto quando a clínica tem assinatura ainda não liberada e (checkout há < 7 dias OU
  teste acabado) — se houver cobrança paga e nenhuma vencida, libera pela mesma RPC. O
  resultado (`sincronizacao`) aparece em Configurações e em /assinatura com o motivo exato
  quando falha (token ausente/divergente, migration 020, Asaas fora) + botão "Já paguei".
  Webhook responde **503** quando `ASAAS_WEBHOOK_TOKEN` não está na Vercel e 401 quando o
  token enviado pelo Asaas não bate — dá pra conferir com curl sem abrir o log.
- Env vars: `ASAAS_API_KEY`, `ASAAS_AMBIENTE` (a chave decide quando tem prefixo:
  `$aact_prod_` = API real, `$aact_hmlg_` = sandbox; sem prefixo, `producao` usa a API real e
  qualquer outra coisa usa sandbox), `ASAAS_WEBHOOK_TOKEN`. Sem `ASAAS_API_KEY`, o checkout cai no WhatsApp.
- Migration 020 também fecha uma falha: antes o dono podia editar `status_assinatura`/
  `trial_termina_em` da própria clínica via API e se auto-liberar. Trigger
  `proteger_campos_assinatura` bloqueia isso pra role `authenticated`.

## Sessão de login

- Login vale só enquanto o navegador está aberto (decisão do Enzo, 2026-10-07): os cookies do
  Supabase são gravados sem `maxAge` (`lib/supabase/sessao.ts`, usado em server, middleware e
  client). Fechou o navegador, volta pela tela de login.
- Funcionário com a clínica sem dados vê um aviso simples no /dashboard, nunca o passo a passo
  de configuração (`PrimeirosPassos` é só do gestor).

## Links de e-mail (confirmação / nova senha)

- Base do link vem de `lib/url-publica.ts#urlPublica()`: em qualquer endereço `*.vercel.app`
  (o de produção ou o de uma versão específica, protegido — abria a tela de login da Vercel
  no celular) usa o domínio oficial `https://www.altheastrategy.com.br`.
- `app/auth/callback` aceita `token_hash`+`type` (abre sessão em qualquer aparelho — exige os
  templates "Confirm signup" e "Reset password" do Supabase apontando pra
  `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email` / `type=recovery`) e
  `code` (PKCE, só no mesmo navegador; em outro aparelho vai pro login com "E-mail confirmado").

- Templates de e-mail (PT) versionados em `supabase/templates/` (confirmar-cadastro,
  redefinir-senha) — colar em Supabase → Authentication → Emails → Templates. O remetente
  (`nao-responda@altheastrategy.com.br`, SMTP do Resend) aparece no texto `auth.comum.olheSpam`:
  se trocar o remetente no Supabase, trocar lá também.

## Tema claro/escuro

- Cookie `althea_tema` (claro|escuro, lib/theme.ts); o layout raiz põe `class="dark"` no
  <html> no servidor, então não pisca. Botão `components/theme/theme-toggle.tsx` ao lado de
  cada seletor de idioma.
- Sistema (Tailwind): cores viram variáveis em app/globals.css. Use `text-ink` pra texto
  (não `text-navy`), `bg-card` pra superfícies (não `bg-white`), `text-green-ink` pra
  texto verde, e a escala `neutral-*` (remapeada no escuro). `navy`/`navy-deep` continuam
  sendo a cor da marca em fundos sólidos (sidebar, hero, card de previsão).
- Site (CSS module app/page.module.css): `:global(.dark) .siteRoot` sobrescreve as
  variáveis; logo navy troca pela branca via `.logoOnLight`/`.logoOnDark`.

## Internacionalização (PT/EN)

- Sem biblioteca. Idioma no cookie `althea_lang` (lib/i18n/config.ts); seletor
  `components/i18n/language-switcher.tsx` no topo do site, das telas de auth, no menu do
  sistema (desktop) e na barra do topo (celular).
- Textos em `lib/i18n/messages/<area>.ts`, PT e EN lado a lado; o tipo do EN é o do PT,
  então faltar tradução é erro de tipo. Server Components: `getMessages()` (lib/i18n/server);
  Client Components: `useT()`. Textos com negrito usam `**marcação**` + `rich()`.
- Dicionários com funções (interpolação) nunca passam como prop Server→Client — por isso
  os dois idiomas vão no bundle do cliente e `useT()` escolhe pelo contexto.
- Erros de server action: `erro("texto em PT")` (lib/i18n/server) consulta
  `lib/i18n/erros.ts` (PT→EN). Validação no formulário: `useTraduzErro()`.
- Alertas do Motor carregam `mensagem` estruturada (`AlertaMensagem` em lib/motor/types);
  a UI monta o título no idioma. `titulo` em PT continua pro chat e pros testes.
- Dados gravados em PT no banco (categorias de lançamento, formas de pagamento, status)
  continuam em PT — só o rótulo muda. Moeda e datas numéricas seguem formato brasileiro
  nos dois idiomas; nomes de mês usam `monthName(i, locale)` / `formatLongDate`.
- Chat de IA recebe instrução pra responder em inglês quando o cookie é `en`.
- Componente que usa `getMessages()` é de servidor: não pode ser importado por um
  `"use client"` (quebra no build).

**Identidade visual definida:** landing oficial em `/` usa direção "clinicorp-style" (hero card sobre fundo pálido, formulário de lead, showcase em abas, tabela comparativa) — decisão já tomada, ver `app/landing-page.tsx`.

---

## Contexto de Negócio

- Estágio: pré-receita, MVP funcional, zero cliente pagante
- Incubadora: FECAP (programa ativo)
- Founder: Enzo (solo — dev + produto + estratégia)
- Próximo milestone crítico: primeiro cliente pagante, não nova feature
- KPIs do modelo financeiro são benchmarks de mercado, não números próprios

---

## O que Não Mudar Sem Discussão

- Stack (Next.js 14 + Supabase + Vercel + Groq) — decisão tomada, não reavaliar por sessão
- Posicionamento: não é ERP, não é substituto de contador, não é para MEI
- A dor central é dissociação financeira-operacional — não gestão tributária
