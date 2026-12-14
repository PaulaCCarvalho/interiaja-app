# InterIAja

Plataforma educacional para criar apresentações interativas e envolver estudantes em atividades ao vivo. Professores podem compartilhar uma sessão e acompanhar respostas e relatórios em tempo real.

## Recursos

- Criação e edição de apresentações e sessões ao vivo.
- Atividades de múltipla escolha, nuvem de palavras, escala, resposta aberta, ranking e flashcards.
- Participação por estudantes e visualização de relatórios.
- Geração de conteúdo e análise de respostas com integração opcional à OpenAI.
- Autenticação local e integração opcional com Google.

## Tecnologias

- Frontend: React, TypeScript e Vite.
- Backend: Node.js, Express, Socket.IO e TypeScript.
- Banco de dados: PostgreSQL e Prisma.

## Requisitos

- Node.js 20 ou superior e pnpm.
- Docker com Docker Compose.
- PostgreSQL 16 (o Compose de desenvolvimento inicia um banco local).

## Executar localmente

1. Clone o repositório e crie os arquivos de configuração:

   ```sh
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

   No PowerShell, use `Copy-Item` no lugar de `cp`. Os valores `local-only-*` são apenas para desenvolvimento; gere segredos próprios antes de qualquer implantação.

2. Inicie o PostgreSQL:

   ```sh
   docker compose -f docker-compose.yml.dev up -d db
   ```

3. Instale as dependências, gere o cliente Prisma e aplique as migrações:

   ```sh
   cd backend
   pnpm install
   pnpm db:generate
   pnpm db:deploy
   ```

4. No mesmo terminal, inicie o backend:

   ```sh
   pnpm dev
   ```

5. Em outro terminal, instale as dependências e inicie o frontend:

   ```sh
   cd frontend
   pnpm install
   pnpm dev
   ```

   Abra a URL exibida pelo Vite (por padrão, `http://localhost:5173`).

O arquivo `backend/.env` usa `localhost` porque os comandos de desenvolvimento executam na máquina host. Se executar o backend em um contêiner, ajuste `DATABASE_URL` para usar o nome do serviço de banco (`db`) e configure o Compose de acordo.

Os arquivos Compose de produção são pontos de partida para implantação e exigem configuração própria. Para usar `docker-compose.volumes.yml`, copie `.env.example` para `.env` e `backend/.env.production.example` para `backend/.env.production`; substitua os valores de exemplo e use a mesma senha em `POSTGRES_PASSWORD` e na URL do banco (codifique caracteres especiais da senha na URL). Ajuste também `server_name` e os certificados em `nginx/production.conf` para o seu domínio. O fluxo de deploy incluído é específico da infraestrutura original; para usá-lo, configure os segredos do GitHub Actions, incluindo `POSTGRES_PASSWORD`, e revise os destinos antes de habilitá-lo.

### Integrações opcionais

- Para autenticação Google, configure `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no backend e `VITE_GOOGLE_CLIENT_ID` no frontend. Cadastre as origens locais e de produção no console do Google.
- Para geração e análise com IA, configure `AI_API_TYPE=openai`, `OPENAI_API_KEY` e opcionalmente `AI_MODEL` e `OPENAI_BASE_URL` no backend. Use `USE_MOCK_AI=true` para respostas simuladas. Sem uma chave válida e com o provedor configurado como `openai`, os recursos dependentes de IA não estarão disponíveis.

## Scripts úteis

Execute os scripts dentro de `backend/` ou `frontend/`:

| Diretório | Comando | Descrição |
| --- | --- | --- |
| `backend` | `pnpm dev` | Inicia o backend em modo de desenvolvimento. |
| `backend` | `pnpm build` | Gera o cliente Prisma e compila o backend. |
| `backend` | `pnpm db:deploy` | Aplica migrações existentes. |
| `frontend` | `pnpm dev` | Inicia o servidor de desenvolvimento do Vite. |
| `frontend` | `pnpm build` | Verifica os tipos e gera o build de produção. |
| `frontend` | `pnpm lint` | Executa o ESLint. |

## Contribuir

Contribuições são bem-vindas. Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para preparar o ambiente e enviar alterações. Para relatar uma vulnerabilidade, siga as instruções em [SECURITY.md](SECURITY.md), em vez de publicar detalhes em uma issue.

## Licença

Este projeto está licenciado sob a licença MIT. Consulte [LICENSE](LICENSE).
