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

## Modelo de Negócio

| Plano | Preço/mês | O que inclui |
|-------|-----------|--------------|
| Essencial | R$ 89 | Agenda + Financeiro + Custo por Procedimento |
| Profissional | R$ 149 | Todos os módulos + CRM + Radar de Vazamentos |
| Clínica | R$ 249 | Multiprofissional (até 5 usuários) + IA financeira completa |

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

Atualizado em 2026-09-22. Meta: sistema e site prontos até sexta.

```
1. ✅  Migrations 014/015/016 rodadas no Supabase (2026-09-22) — cadastro, onboarding com
       área de atuação, tratamentos/documentos/notas fiscais e CPF por clínica confirmados
       funcionando com login real
2. ✅  Painel Tributário construído em /tributario (2026-09-22) — regime, RBT12 (faturamento
       12 meses) e estimativa de faixa/alíquota do Simples Nacional (Anexo III), tudo
       claramente rotulado como estimativa, nunca cálculo oficial (`lib/calculos.ts`,
       `estimarSimplesAnexoIII`, com testes)
3. ✅  app/api/ai/route.ts removido (2026-09-22) — sem UI, redundante com Motor de Regras + chat.
       `callGroqJSON` também removido de lib/ai/groq.ts por estar sem uso
4. ✅  Edição de agendamento existente adicionada (2026-09-22) — botão de editar no card do
       kanban e na lista do painel do dia (`updateAgendamento` em agenda/actions.ts)
5. 🔴  Confirmar se o deploy de produção (Vercel) está de fato publicando o `main` atual
       (não há projeto Vercel linkado neste checkout local — confirmar via painel Vercel)
6. 🟡  Continuar validando com login real: Documentos de paciente, Notas Fiscais e o novo
       Painel Tributário ainda não testados na prática (Dashboard, Procedimentos, chat,
       Tratamentos, edição de agendamento, cadastro/onboarding já confirmados em 2026-09-22)
7. 🟢  Notas Fiscais é mock deliberado — decidir se integra de verdade com um provedor de
       NF-e (NFe.io/eNotas/Focus) depois de sexta, e qual
8. 🟢  Compliance LGPD — política de dado formal (o código já restringe o que vai pro Groq)
9. 🟢  Otimizar imagens da landing (`<img>` → `next/image`) — aviso de lint, não bloqueia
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
