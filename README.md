# 💰 App Financeiro Pessoal — PWA Offline-First

App pessoal para controle de plantões médicos, receitas, despesas e cálculo de IRRF (Cemerge),
com suporte offline completo e sincronização opcional via Supabase.

---

## 🚀 Como rodar localmente

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente (opcional — só se quiser sync na nuvem)
```bash
cp .env.example .env
# Edite .env com suas credenciais do Supabase
```

### 3. Rodar em desenvolvimento
```bash
npm run dev
```

### 4. Build para produção
```bash
npm run build
```

---

## ☁️ Deploy no Vercel (recomendado — gratuito)

1. Crie conta em [vercel.com](https://vercel.com)
2. Instale o CLI: `npm i -g vercel`
3. Na pasta do projeto: `vercel`
4. Siga o assistente (framework: Vite)
5. Configure as variáveis de ambiente no painel do Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

---

## 🗄️ Configurar Supabase (opcional — para sync entre dispositivos)

1. Crie conta em [supabase.com](https://supabase.com)
2. Crie um projeto
3. No **SQL Editor**, rode o SQL que aparece na tela de Config do app
4. Em **Settings → API**, copie a URL e a chave `anon`
5. Cole no `.env` ou nas variáveis do Vercel

---

## 📱 Instalar como PWA no celular

### Android (Chrome)
1. Abra o app no Chrome
2. Toque nos 3 pontos → "Adicionar à tela inicial"

### iPhone (Safari)
1. Abra o app no Safari
2. Toque no botão compartilhar → "Adicionar à tela de início"

---

## 🏗️ Stack

| Tecnologia       | Função                              |
|------------------|-------------------------------------|
| React 18 + Vite  | Interface e build                   |
| Tailwind CSS     | Estilização                         |
| Dexie.js         | Banco de dados local (IndexedDB)    |
| Supabase         | Sincronização na nuvem (PostgreSQL) |
| vite-plugin-pwa  | Service Worker + manifest PWA       |
| Recharts         | Gráficos do Dashboard               |
| React Router     | Navegação entre telas               |

---

## 📂 Estrutura

```
src/
├── db/
│   └── dexie.js          # Schema do banco local (IndexedDB)
├── lib/
│   ├── supabase.js        # Cliente Supabase
│   └── sync.js            # Lógica de sincronização offline/online
├── utils/
│   └── calculos.js        # IRRF, Cemerge, formatações
├── components/
│   ├── Layout.jsx          # Shell com header e nav
│   ├── Modal.jsx           # Bottom sheet reutilizável
│   └── SyncStatus.jsx      # Botão de sync com status
└── pages/
    ├── Dashboard.jsx       # Visão consolidada + gráficos
    ├── Plantoes.jsx        # CRUD de plantões
    ├── Movimentos.jsx      # CRUD de receitas/despesas
    ├── Cemerge.jsx         # Cálculo IRRF por mês
    └── Config.jsx          # Valores de plantão e taxa
```

---

## 💡 Como funciona o offline-first

1. **Todos os dados são salvos primeiro no dispositivo** (IndexedDB via Dexie)
2. Cada registro tem um campo `synced: 0` (pendente) ou `synced: 1` (sincronizado)
3. Quando o app detecta conexão com a internet, envia automaticamente os pendentes ao Supabase
4. Em seguida puxa as mudanças feitas em outros dispositivos
5. Sem internet: funciona 100% normalmente, tudo salvo localmente

---

## 🔐 Segurança

- Os dados ficam no seu dispositivo por padrão
- O Supabase usa RLS (Row Level Security) — configure as políticas para restringir acesso ao seu usuário
- A `anon key` do Supabase é segura para uso no frontend com RLS configurado
# app
# app-financeir
# app-financeir
