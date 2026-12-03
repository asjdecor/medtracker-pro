# MedTracker Pro

Gestão inteligente de medicamentos em português: doses do dia, adesão, estoque, consultas, diário de sintomas, cartão de emergência, relatório para o médico e IA clínica (leitura de receita por foto, resumo de exames, interações e assistente por voz).

**App:** https://asjdecor.github.io/medtracker-pro/

## Funcionalidades

- **Hoje e Modo Tela Simples (Idoso)**: linha do tempo das doses por período com foto da caixa/comprimido, registro de quem deu a dose (paciente ou cuidador), contagem para a próxima dose, adesão de 7 dias, sequência, alerta e reposição/WhatsApp para farmácia, lembrete de backup e **Modo Tela Simples** ampliado com botão gigante **"JÁ TOMEI"** e **SOS**.
- **Medicamentos, Segurança Clínica e Farmácia Popular**: horários fixos, intervalo, dias específicos da semana ou dias alternados; detecção de princípio ativo duplicado (genérico × marca), alertas de espaçamento seguro (ex.: Levotiroxina em jejum vs. Omeprazol/Cálcio/Ferro, diuréticos à noite), selo **Farmácia Popular (SUS)**, foto da caixa, "Bula em linguagem simples" (com leitura em voz alta), print de receituário em PNG/PDF e galeria com validade de receita.
- **Lembretes e Alarmes Offline**: campainha sonora offline (Web Audio), vibração, leitura em voz alta, confirmação por voz no modal (*"tomei"*, *"adiar"*, *"pular"*), janela segura anti-overdose, horário silencioso noturno e arquivo `.ics`.
- **IA Clínica e Decifrador de Letra de Médico**: foto ou PDF da receita (com extrator offline de texto em PDF digital), realce adaptativo de tinta e análise dupla para decifrar caligrafia médica, decifrador offline de siglas (`VO`, `12/12h`, `ACM`, `SN`), resumo de exames e assistente por voz.
- **Sinais Vitais, Radar e Vacinas**: registro de pressão arterial, glicemia, SpO2, pulso e peso com alertas automáticos de faixa crítica/atenção e gráfico de 30 dias; **Radar Sintoma × Medicamento** no Diário e no Relatório; checklist pré-consulta e **Carteirinha de Vacinas**; **QR Code 100% offline** no Cartão de Emergência + atalhos no mapa para Pronto-socorro e Farmácia 24h.
- PWA instalável e offline, tema escuro, texto ampliado, backup/restauração em JSON e imagem de referência e fundo acolhedora (`public/casal-idoso.jpg`).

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
npm test           # testes unitários (schedule, segurança clínica, dicionário BR, QR e lembretes)
npm run lint       # oxlint
npm run build      # gera dist/
```

Crie um `.env.local` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para testar o modo nuvem localmente.

### Publicação

**Automática:** todo `git push` no branch `main` roda automaticamente `lint`, `test`, `build` e publica o app via GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)), e o PWA instalado recarrega quando a nova versão ativa. Para testar, validar, enviar o commit e disparar o deploy em um comando: `npm run publish` (ou apenas redeploy pela aba **Actions → Deploy to GitHub Pages → Run workflow** / `npm run deploy`).

Para ativar a nuvem (Supabase) no deploy automático, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Settings → Secrets and variables → Actions → Variables**.

Pelo terminal, `npm run deploy` dispara o mesmo deploy.

> O MedTracker Pro organiza informações; não substitui orientação de médico ou farmacêutico.
