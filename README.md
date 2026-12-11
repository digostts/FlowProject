# FlowProject

Aplicação web para organizar projetos de Business Intelligence, análise de dados, ciência de dados, automação e desenvolvimento em um único workspace.

O FlowProject reúne projetos e demandas em um painel simples, com acompanhamento de status, prioridades, responsáveis e prazos.

## Funcionalidades

- **Visão geral:** indicadores de projetos e demandas, progresso, distribuição por prioridade, etapas do fluxo e próximos prazos.
- **Projetos:** cadastro, edição, exclusão e acompanhamento de iniciativas por área, responsável, status e prazo.
- **Demandas:** cadastro e edição de atividades, vínculo com projetos, prioridade, responsável, prazo e descrição.
- **Quadro Kanban:** movimentação de demandas entre etapas por arrastar e soltar.
- **Lista:** visualização tabular das demandas.
- **Filtros e busca:** pesquisa por texto e filtros por projeto, status, prioridade e área.
- **Backup:** exportação e importação dos dados em JSON.
- **Persistência local:** os dados são salvos no armazenamento local do navegador.

## Tecnologias

- HTML5
- CSS3
- JavaScript (Vanilla)
- LocalStorage API

Não há dependências de frameworks, servidor ou banco de dados para executar a versão atual.

## Como executar

### Localmente

1. Clone o repositório:

   \`\`\`bash
   git clone https://github.com/digostts/FlowProject.git
   \`\`\`

2. Abra a pasta do projeto.
3. Abra o arquivo \`index.html\` no navegador.

Também é possível utilizar uma extensão de servidor local, como Live Server, durante o desenvolvimento.

### GitHub Pages

O projeto é estático e pode ser publicado pelo GitHub Pages:

1. Acesse **Settings → Pages** no repositório.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha a branch \`main\` e a pasta \`/ (root)\`.
4. Salve a configuração e aguarde a publicação.

## Armazenamento e backup

A versão atual utiliza o LocalStorage do navegador. Isso significa que:

- Os dados permanecem salvos no navegador utilizado, mesmo depois de fechar a página.
- Os registros não são sincronizados automaticamente entre dispositivos ou navegadores.
- Limpar os dados do navegador pode remover os registros locais.
- Recomenda-se exportar backups JSON periodicamente.
- Ao importar um backup, os dados existentes no navegador serão substituídos.

O aplicativo inicia com registros demonstrativos para facilitar a exploração das telas. Eles podem ser editados ou excluídos normalmente.

## Estrutura do projeto

\`\`\`text
FlowProject/
├── assets/
│   └── favicon.svg
├── index.html
├── styles.css
├── app.js
└── README.md
\`\`\`

## Escopo da versão atual

O FlowProject foi desenvolvido como uma aplicação front-end funcional, adequada para uso individual e demonstração. Ainda não possui autenticação, banco de dados remoto, colaboração em tempo real ou sincronização entre usuários. Esses recursos exigiriam uma camada de backend e controle de acesso.

## Próximas evoluções

- Autenticação e perfis de usuário.
- Banco de dados remoto e sincronização.
- Colaboração entre equipes e comentários nas demandas.
- Histórico de alterações e notificações.
- Relatórios e métricas personalizáveis.

## Licença

Este projeto está disponibilizado sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) quando incluído na distribuição.
