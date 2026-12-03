# MedTracker Pro

Gestão inteligente de medicamentos em português: doses do dia, adesão, estoque, consultas, diário de sintomas, cartão de emergência, relatório para o médico e IA clínica (leitura de receita por foto, resumo de exames, interações e assistente por voz).

**App:** https://asjdecor.github.io/medtracker-pro/

## Funcionalidades

- **Hoje**: linha do tempo das doses por período (Manhã, Tarde, Noite, Madrugada) com "Tomei / Pular / Desfazer", contagem para a próxima dose, adesão de 7 dias, sequência de dias completos, alerta e reposição rápida de estoque, e painel de **doses não tomadas** (hoje e ontem) com aviso por WhatsApp para familiar/cuidador.
- **Medicamentos e Print de Receituário**: horários fixos, intervalo (a cada X horas) ou "se necessário"; início/fim do tratamento; estoque que baixa sozinho a cada dose; autocompletar com dicionário brasileiro de medicamentos; geração de **Print de Receituário em PNG / PDF** (com quadro de horários) e **galeria offline de fotos de receitas**.
- **Lembretes e Alarmes Offline**: campainha sonora offline (Web Audio), vibração, leitura em voz alta, modal com soneca ("Adiar 10 min"), alerta automático após atraso configurável (15/30/60 min), notificações do navegador e arquivo `.ics` com alarmes diários e de conferência.
- **IA Clínica e Decifrador de Letra de Médico**: foto ou PDF da receita com **realce adaptativo de tinta**, rotação e análise dupla (original + alto contraste) para decifrar caligrafia médica, nível de confiança e nomes alternativos; **decifrador offline de texto e siglas médicas** (`VO`, `12/12h`, `8/8h`, `ACM`, `SN`) que funciona mesmo sem chave de IA; resumo de exames; checagem de interações e assistente por voz.
- **Médicos e Ligação de Emergência**: lista de médicos com telefones visíveis, máscara automática, busca, filtro de emergência, telefone de plantão, ligar/WhatsApp/copiar número com 1 toque e barra rápida de ligação de emergência.
- **Consultas, Diário e Emergência**: consultas com perguntas para o médico e alarmes (1 dia e 2 horas antes); diário de sintomas com intensidade 0–10 e gráfico de 30 dias; **Relatório** imprimível/PDF; **Cartão de emergência** imprimível e exportável em PNG com médicos de referência, tipo sanguíneo, alergias e contatos; botão **SOS** (192, 193, 190, Disque-Intoxicação, médicos e contatos).
- PWA instalável e offline, tema escuro, texto ampliado, backup/restauração em JSON e ilustração acolhedora local (`public/casal-idoso.svg`).

## Dados: local ou nuvem

Sem configuração, o app roda em **modo local**: os dados ficam no navegador do usuário.

Para ativar contas e sincronização entre aparelhos com **Supabase**:

1. Crie um projeto em https://supabase.com (plano gratuito).
2. No **SQL Editor**, rode o conteúdo de [`supabase/schema.sql`](supabase/schema.sql).
3. Em **Authentication → URL Configuration**, coloque `https://asjdecor.github.io/medtracker-pro/` em *Site URL* e em *Redirect URLs*.
4. (Opcional) Em **Authentication → Providers → Google**, ative o login com Google.
5. Crie `.env.local` na raiz com `VITE_SUPABASE_URL=...` e `VITE_SUPABASE_ANON_KEY=...` (em Supabase → Project Settings → API).
6. Cadastre as mesmas duas chaves em **Settings → Secrets and variables → Actions → Variables** e publique de novo: `npm run deploy`.

A chave `anon` é pública por design; a proteção vem das políticas RLS do `schema.sql` (cada usuário só lê e grava as próprias linhas). As chaves de IA nunca são sincronizadas: ficam só no aparelho.

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/
```

Crie um `.env.local` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para testar o modo nuvem localmente.

### Publicação

**Automática:** todo `git push` no branch `main` publica o app via GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). Para publicar sem novo commit: aba **Actions → Deploy to GitHub Pages → Run workflow**.

Para ativar a nuvem (Supabase) no deploy automático, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Settings → Secrets and variables → Actions → Variables**.

Pelo terminal, `npm run deploy` dispara o mesmo deploy.

> O MedTracker Pro organiza informações; não substitui orientação de médico ou farmacêutico.
