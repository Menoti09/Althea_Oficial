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

| Módulo | Status | Prioridade |
|--------|--------|------------|
| Radar de Vazamentos | Construído | Validar inputs reais |
| Custo por Procedimento | Construído — **incompleto** | 🔴 CRÍTICO |
| Calculadora de Precificação | Construído | Depende do custo real |
| Previsão de Caixa | Construído | Validar com agenda real |

**Gap crítico no Custo por Procedimento:**
Os campos atuais capturam preço de venda. Precisam capturar:
- Custo de material de consumo por procedimento
- Custo de laboratório (quando aplicável)
- Taxa de hora do profissional (valor hora × duração)
- Overhead proporcional (aluguel, energia, equipamento)

Sem esses inputs, a IA calcula margem em cima de dado incompleto.

### SUPORTE — sustentam o núcleo

| Módulo | Status |
|--------|--------|
| Dashboard | Construído |
| Financeiro | Construído |
| Agenda | Construído |
| Pacientes / Prontuário | Construído |
| CRM | Construído |
| Relatórios | Construído |
| Painel Tributário | Construído — contexto fiscal, não substituição de contador |

---

## IAs do Produto

```
IA 1  →  Dashboard + Radar de Vazamentos + Resumo Mensal
IA 2  →  Custo por Procedimento + Calculadora de Precificação
IA 3  →  Painel Tributário + Previsão de Caixa
```

Todas via Groq (llama-3.3-70b-versatile) através de edge function proxy no Vercel.
Dado sensível (paciente, financeiro) não pode ser enviado diretamente à API — passar apenas agregados e metadados.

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

```
1. 🔴  Corrigir Custo por Procedimento — adicionar campos de insumo real
2. 🟡  Conectar agenda com Previsão de Caixa — usar consultas confirmadas como input
3. 🟡  Validar Radar de Vazamentos com dados reais de teste
4. 🟢  Compliance LGPD — política de dado e revisão de o que vai para o Groq
5. 🟢  Definir identidade visual única (navy/cream vs branco/verde)
```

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
