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
Deploy:      Vercel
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

---

## Módulos: Núcleo vs Suporte

### NÚCLEO — onde o produto ganha

| Módulo | Status | Observação |
|--------|--------|------------|
| Radar de Vazamentos | Construído | Alertas reais no dashboard via Motor de Regras (`desvioComponenteCusto`) |
| Custo por Procedimento | **Construído e completo** | Form já captura material, laboratório, hora-profissional e duração (`components/procedimentos/new-procedimento-button.tsx`) — o gap antigo foi resolvido, overhead é derivado do custo fixo/horas úteis |
| Calculadora de Precificação | Construído | Depende do custo real (já disponível) |
| Previsão de Caixa | **Construído e com UI** | Cálculo em `lib/ai/get-ai-context-data.ts` (`previsao.saldoProjetado30Dias`), exibido em card no `/dashboard` (`components/dashboard/previsao-caixa.tsx`) |

### SUPORTE — sustentam o núcleo

| Módulo | Status |
|--------|--------|
| Dashboard | Construído — inclui Radar de Alertas e Previsão de Caixa |
| Financeiro | Construído |
| Agenda | Construído — criar, editar (data/horário/paciente/procedimento/status/valor) e mudar status |
| Pacientes / Prontuário | Construído — abas de Orçamentos, Débitos, Tratamentos e Documentos com criação funcional |
| CRM | Construído — conversão de lead oferece criar paciente automaticamente |
| Relatórios | Construído |
| Painel Tributário | Construído (2026-09-22) — `/tributario`: regime, faturamento 12 meses (RBT12), e pra Simples Nacional uma estimativa de faixa/alíquota (Anexo III). Contexto fiscal, não substituição de contador — todo número estimado é rotulado como tal. |
| Chat de dúvidas (IA) | Construído em dois pontos: widget flutuante em todo o dashboard (`components/chat/chat-widget.tsx`) e card embutido em `/ia` (`components/dashboard/ia-chat-card.tsx`) — ambos reaproveitam `components/chat/chat-panel.tsx` e chamam `/api/chat`, respondendo com dados agregados reais da clínica (via `getMotorContext`) |
| Tratamentos (paciente) | Construído — aba em Pacientes, campo "dente" só aparece se `clinicas.tipo` for `dental`/`both` |
| Documentos (paciente) | Construído — aba em Pacientes: Contrato, Termo de Consentimento, Receituário, Atestado (texto simples, sem template visual/assinatura digital) |
| Notas Fiscais | **Mock intencional** — registro interno em `/notas-fiscais`, sem integração com emissor de NF-e (NFe.io/eNotas/Focus). UI deixa isso explícito pro usuário. |
| Landing → sistema | A landing (`/`) agora tem "Entrar" (`/login`) e "Criar conta" (`/cadastro`) na nav — antes não existia nenhum caminho da landing pro app real, só o formulário de lead. **Sem gate de plano/pagamento ainda** (decisão explícita: fica pra depois de sexta) — qualquer cadastro entra livre no onboarding. |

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

---

## Design System

```
Navy:   #003049  →  títulos, headers, elementos primários
Green:  #2E9E70  →  ações, sucesso, accent principal
Amber:  #D4820A  →  alertas, atenção
White:  #FFFFFF  →  background padrão
```

Estética: Stripe / Linear / Vercel — minimalista, funcional, sem exagero visual.

---

## Modelo de Negócio e Trial (implementado em 2026-09-23)

**3 planos**, definidos em `lib/planos/config.ts` (fonte única — reaproveitado em `/planos`, `/assinar` e nas telas de upsell):

| Plano | Preço/mês | O que inclui |
|-------|-----------|--------------|
| Grátis | R$ 0 (30 dias, sem cartão) | Acesso **completo** — nível Profissional pra todo mundo durante o trial |
| Essencial | R$ 89 | Dashboard, Financeiro, Custo por Procedimento, Agenda, Pacientes, Radar de Alertas/Previsão de Caixa (Motor de Regras), Relatórios |
| Profissional | R$ 149 | Tudo do Essencial + CRM com automação + Painel Tributário + Notas Fiscais + Chat com IA |

**Como funciona o trial**: `clinicas.trial_termina_em` (setado em `criar_clinica`, `now() + 30 dias`) e `clinicas.plano_escolhido` (sinalizado na landing `/planos?plano=X` antes do cadastro, sobrevive ao redirect do e-mail via `user_metadata`, só passa a valer quando o trial acaba). Durante o trial, `planoEfetivo` é sempre `"profissional"` — todo mundo vê o produto inteiro antes de decidir.

**Bloqueio pós-trial**: `lib/auth/get-clinica.ts#getAssinaturaStatus()` calcula `acessoLiberado` (trial ativo OU `status_assinatura = 'ativa'`) e `planoEfetivo`. O layout do dashboard (`app/(dashboard)/layout.tsx`) redireciona pra `/assinar` quando `!acessoLiberado`.

**Sem processador de pagamento integrado ainda** (decisão explícita, 2026-09-23) — o botão "assinar" em `/assinar` e nas telas de upsell abre WhatsApp (`lib/planos/config.ts#linkAssinarWhatsApp`) pra fechamento manual. `status_assinatura` só vira `'ativa'` se alguém atualizar a linha manualmente no Supabase depois de confirmar o pagamento fora do sistema. **Quando integrar cobrança de verdade** (Stripe ou algo tipo Asaas/Pagar.me pra Pix/boleto — decisão de negócio, ainda não tomada), isso vira automático via webhook.

**Gate de módulos** (CRM, Tributário, Notas Fiscais, chat de IA): item continua visível no menu lateral com selo "PRO" (`components/dashboard/sidebar.tsx`), mas o conteúdo é trocado por `components/planos/upsell-screen.tsx` quando `planoEfetivo === "essencial"`. O chat é travado tanto na tela quanto na API (`app/api/chat/route.ts` recusa com 403) — sem isso, dava pra chamar a rota direto e usar a API paga de graça. IA (Radar + Previsão, que rodam local sem custo de API) continuam liberados no Essencial — só o chat (que gera custo por mensagem) é Profissional.

---

## Regras de Desenvolvimento

### Sempre
- TypeScript strict — sem `any`
- Componentes com responsabilidade única
- RLS (Row Level Security) ativo e forçado no Supabase — dado de clínica isolado por tenant via `public.user_clinica_ids()`
- `clinica_id` obtido com `await getClinicaId()` (`lib/auth/get-clinica.ts`) em todo insert/update que precisar dele
- Variáveis de ambiente para todas as chaves (Groq, Supabase, etc.) — nunca hardcoded
- Testar fluxo completo antes de marcar como feito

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

Atualizado em 2026-09-24. Meta: sistema e site prontos até sexta.

```
0. 🔴  Rodar supabase/migrations/019_pacientes_convenio.sql no Supabase Studio (além da
       018 abaixo, ainda pendente) — sem ela, `convenio` não existe em `pacientes` e o
       formulário de paciente quebra ao salvar esse campo.
1. 🔴  Rodar supabase/migrations/018_planos_trial.sql no Supabase Studio — sem ela, trial/
       plano/bloqueio pós-trial não funcionam (clinicas.trial_termina_em/plano_escolhido/
       status_assinatura não existem, criar_clinica quebra)
2. 🔴  supabase/migrations/014_contatos_site.sql precisa ser rodada de novo — confirmado
       via SQL Editor que a tabela contatos_site não existe (erro 42P01), então o
       formulário de lead da landing continua falhando mesmo com o deploy novo no ar
3. 🔴  Comprar domínio próprio e configurar SMTP custom no Supabase (Authentication →
       Emails → SMTP) — sem isso, e-mail de confirmação/recuperação usa o serviço padrão
       do Supabase, limitado a poucos e-mails/hora (provavelmente já sendo estourado nos
       testes). `usealthea.com.br` está disponível por R$40/ano (confirmado no Registro.br,
       2026-09-23) — recomendado sobre Vercel Domains pelo custo e confiança local pro
       público-alvo. Depois de comprado: apontar DNS pro Vercel + verificar domínio no
       Resend (recomendado) + preencher host/porta/usuário/senha no Supabase.
4. ✅  CRM redesenhado estilo pipeline (2026-09-23) — colunas com total em R$, busca, leads
       ligados a pacientes de verdade (`leads.paciente_id`, migration 017). Automação real:
       agendamento criado / orçamento aprovado / primeira receita avançam o lead sozinhos
       (`lib/crm/avancar-lead.ts`). "Aprovar orçamento" nem existia na UI — adicionado.
5. ✅  Verificação de e-mail e "esqueci minha senha" (2026-09-23) — `/auth/callback`,
       `/esqueci-senha`, `/redefinir-senha`, botão de reenvio tanto no login quanto na
       tela pós-cadastro. Depende do "Confirm email" ligado no Supabase Auth (já feito) e
       do SMTP custom pra não bater no rate limit (item 3 acima).
6. ✅  Planos, trial de 30 dias e gate por módulo (2026-09-23) — ver seção "Modelo de
       Negócio e Trial" acima. `/planos` (landing), `/assinar` (paywall pós-trial), selo
       "PRO" na sidebar, upsell em CRM/Tributário/Notas Fiscais/chat. Cobrança ainda é
       manual via WhatsApp — sem processador de pagamento integrado (decisão explícita).
6b. ✅ Paciente ganhou Convênio (campo novo, migration 019) e Data de nascimento passou a
       aparecer de verdade nos formulários de criar/editar e no cabeçalho do paciente
       (2026-09-24) — antes existia só na coluna do banco, sem UI nenhuma, `updatePaciente`
       nem aceitava o campo. Motivado por feedback direto de usuário mostrando uma tela de
       referência com esses dois campos. `novo-paciente-button.tsx` também foi migrado pro
       design system atual (navy/green) nessa passada, já que estava sendo tocado.
6c. ✅ Plano/trial agora aparece dentro do sistema logado, não só no paywall (2026-09-24) —
       sidebar mostra "Teste grátis · Xd restantes" (link pra Configurações) durante o
       trial; Configurações ganhou um card no topo com status completo (trial vs plano
       ativo, dias restantes, próximo plano, atalho pra /planos, botão de upgrade via
       WhatsApp quando no Essencial). Resolve parte do feedback "não sinto o sistema e os
       planos totalmente integrados" — a outra parte (landing → cadastro → sistema como um
       fluxo único e coerente) segue meio já resolvida pela arquitetura de app único sem
       processador de pagamento (ver "Modelo de Negócio e Trial"), mas vale reavaliar com
       o usuário se ainda sente alguma quebra específica depois dessa mudança.
7. 🟡  Decidir processador de pagamento pra cobrança automática de verdade (Stripe vs
       Asaas/Pagar.me/Iugu — os últimos têm Pix/boleto mais nativos pro Brasil) — sem isso,
       toda assinatura depende de alguém marcar `status_assinatura='ativa'` manualmente
8. 🟡  Continuar validando com login real: CRM (automação), planos/trial, Documentos de
       paciente, Notas Fiscais e Painel Tributário ainda não testados na prática. Tentei
       criar uma conta trial de teste (2026-09-24) pra validar sozinho — cadastro e envio
       do e-mail de confirmação funcionaram (confirma que o serviço padrão de e-mail do
       Supabase ainda está ativo, custom SMTP do item 3 continua pendente), mas o browser
       sandboxado desta sessão bloqueia navegação pra domínios *.supabase.co, então não
       consegui clicar o link de confirmação nem terminar o teste de onboarding/login.
9. 🟢  Notas Fiscais é mock deliberado — decidir se integra de verdade com um provedor de
       NF-e (NFe.io/eNotas/Focus) depois de sexta, e qual
10. ✅ Política de Privacidade (2026-09-24) — `/privacidade`, linkada no rodapé da landing
       e no cadastro. Descreve de verdade a arquitetura atual (RLS, o que cada provedor
       recebe, direitos do titular sob a LGPD) — não é boilerplate genérico, mas também
       não passou por revisão jurídica ainda, vale considerar antes de tratar como final.
11. 🟢 Modo claro/escuro (site + sistema) — fica por último, como combinado, mas antes de
       sexta. Vai exigir passar por praticamente todo componente (nenhum tem suporte a
       tema escuro hoje) — reservar tempo de verdade pra isso quando chegar a vez.
```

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
