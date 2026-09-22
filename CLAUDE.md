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
IA:          Groq API — llama-3.3-70b-versatile (via Vercel edge function proxy)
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
| Agenda | Construído (edição de agendamento existente ainda não existe — só criar e mudar status) |
| Pacientes / Prontuário | Construído — abas de Orçamentos e Débitos com criação funcional |
| CRM | Construído — conversão de lead oferece criar paciente automaticamente |
| Relatórios | Construído |
| Painel Tributário | Construído — contexto fiscal, não substituição de contador |

---

## Motor de Regras (substituindo IA externa para alertas)

O produto migrou de "IA via Groq analisa e aponta alerta" para um **motor determinístico**: regras fixas em `lib/motor/regras/*`, sem chamada a API externa, sem latência, auditável. É isso que a landing page (`/`) já anuncia ("motor financeiro determinístico... sem IA externa").

- `lib/motor/contexto.ts` — monta o `MotorContext` de uma clínica (procedimentos com custo, mix de recebimento, dados agregados)
- `lib/motor/executar.ts` — roda todas as regras registradas e junta os alertas
- `lib/motor/regras/margemNegativa.ts`, `desvioComponenteCusto.ts` — regras atuais, cada uma com teste (`*.test.ts`)
- `components/dashboard/alertas-motor.tsx` — UI no `/dashboard`, já conectada via `getClinicaId()` real

**Para adicionar uma regra nova:** criar em `lib/motor/regras/`, escrever teste, registrar no array `REGRAS` de `lib/motor/executar.ts` — nada mais precisa mudar pra ela aparecer no dashboard.

## IA via Groq (construída, não conectada a nenhuma tela)

`app/api/ai/route.ts` tem 3 análises prontas (radar, resumo, previsão) com prompts que só recebem agregados — mas **nenhuma UI chama essa rota hoje**. Antes de reativar ou remover esse caminho, é decisão de produto: o motor determinístico cobre o mesmo espaço sem depender de API externa. Dado sensível (paciente, financeiro) não pode ser enviado diretamente à API Groq caso essa rota volte a ser usada — apenas agregados e metadados, como os prompts já fazem.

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

Atualizado em 2026-09-21. Meta: sistema e site prontos até sexta.

```
1. 🔴  Rodar supabase/migrations/014_contatos_site.sql no Supabase Studio
       (o formulário de lead da landing já está pronto, só falta a tabela existir)
2. 🔴  Validar Custo por Procedimento e Radar de Vazamentos com dado real de clínica
       (login manual — não pode ser feito por sessão de agente)
3. 🟡  Decidir destino de app/api/ai/route.ts + lib/ai/groq.ts (Groq construído, sem UI)
4. 🟡  Decidir se "editar agendamento existente" entra no escopo (hoje só cria + muda status)
5. 🟢  Compliance LGPD — política de dado formal (o código já restringe o que vai pro Groq)
6. 🟢  Otimizar imagens da landing (`<img>` → `next/image`) — aviso de lint, não bloqueia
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
