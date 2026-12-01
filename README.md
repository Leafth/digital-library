# Sistema de Biblioteca Digital

O sistema tem como objetivo gerenciar o acervo de livros físicos e digitais, contemplando empréstimos, devoluções, reservas e histórico de leitura dos usuários.

O projeto adota a **Arquitetura Hexagonal (Ports and Adapters)** e a **Clean Architecture** como abordagens principais, com **Event-Driven** aplicado de forma complementar ao processamento assíncrono de notificações.

## Documentação Arquitetural

A arquitetura é documentada seguindo o **modelo C4**, com diagramas desenvolvidos em **Structurizr DSL**.

## Links

**[Visualizar diagramas arquiteturais](docs/architecture/architecture.md)**

**[Visualizar documento de arquitetura](docs/documento_de_arquitetura.pdf)**

**[Visualizar slides](docs/slides.pdf)**

## Equipe

| 🧑‍💻                                                                             | Nome                              | Matrícula | GitHub                                                   | Atividades                                                                                                                                     |
| ------------------------------------------------------------------------------ | --------------------------------- | --------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="https://avatars.githubusercontent.com/u/100172647?v=4" width="50" /> | Antonio Felipe Lima Rodrigues     | 565195    | [@Lipez-x](https://github.com/Lipez-x)                   | Coordenação da equipe, diagrama de containers (C2), estruturação inicial da aplicação e módulo de autenticação                                 |
| <img src="https://avatars.githubusercontent.com/u/117535252?v=4" width="50" /> | Carlos Eduardo Alves de Almeida   | 568109    | [@EduardoAlmeida10](https://github.com/EduardoAlmeida10) | Diagramas de containers (C2), diagrama de componentes da API (C3), domínio e modelagem do banco                                                |
| <img src="https://avatars.githubusercontent.com/u/99351206?v=4" width="50" />  | Francisco Henrique Nunes da Silva | 566487    | [@fco-henrique](https://github.com/fco-henrique)         | Definição do sistema, levantamento das funcionalidades, diagrama de código do registro de devoluções (C4), implementação do fluxo de devolução |
| <img src="https://avatars.githubusercontent.com/u/179061047?v=4" width="50" /> | Lizandra Mara de Souza Pinheiro   | 566175    | [@lizandrapinheiro](https://github.com/lizandrapinheiro) | Diagrama de contexto (C1), diagrama de componentes do Processador de Notificações (C3), persistência e transações                              |
| <img src="https://avatars.githubusercontent.com/u/95323145?v=4" width="50" />  | Tobias Alves Couras               | 565022    | [@TobiasTac](https://github.com/TobiasTac)               | Identificação dos concerns arquiteturais, diagrama de código da realização de empréstimos (C4), implementação do fluxo de empréstimos          |
