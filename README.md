# App Hospitalar - Gerenciador de Saúde 🏥

Este projeto é um aplicativo móvel desenvolvido como trabalho final para a disciplina de **Desenvolvimento Multiplataforma** durante meu intercâmbio no **Instituto Politécnico de Bragança (IPB)**, em Portugal. O sistema visa gerenciar a interação entre administradores, médicos e pacientes em um ambiente hospitalar.

## 🚀 Tecnologias Utilizadas

O projeto foi construído utilizando tecnologias modernas de desenvolvimento mobile:

* **Framework:** React Native com Expo (SDK ~54.0.22).
* **Linguagem:** TypeScript para maior segurança e tipagem de dados.
* **Navegação:** Expo Router (File-based routing) e React Navigation Drawer.
* **Backend & Database:** Firebase (Authentication e Firestore).
* **Estilização e Ícones:** FontAwesome6, Ionicons e suporte para arquivos SVG.

## 📦 Estrutura do Projeto

O aplicativo utiliza uma estrutura organizada por perfis de acesso (Roles):

* **`/app/(auth)`**: Fluxos de autenticação, incluindo login, registro e alteração de senha obrigatória no primeiro acesso.
* **`/app/(app)/(drawer)/admin`**: Painel administrativo para gestão de hospitais, médicos e pacientes.
* **`/app/(app)/(drawer)/medic`**: Interface médica para acompanhamento de pacientes, diários clínicos e chats.
* **`/app/(app)/(drawer)/patient`**: Área do paciente para consulta de histórico, diários e solicitações.

## 🛠️ Funcionalidades Principais

* **Controle de Acesso Dinâmico:** O sistema identifica o perfil do usuário no Firestore e o redireciona automaticamente para sua respectiva Home.
* **Segurança:** Implementação de fluxo de troca de senha obrigatória para novos usuários (`firstLogin`).
* **Gestão de Unidades:** Administração de enfermarias, leitos e serviços hospitalares.
* **Comunicação:** Sistema de chat em tempo real entre médicos e pacientes.
* **Prontuário Digital:** Registro e visualização de diários de pacientes e histórico clínico.

## 🔧 Configuração e Execução

### Pré-requisitos
* Node.js instalado.
* Expo Go no dispositivo móvel ou simulador configurado.

### Instalação
1.  Clone o repositório.
2.  Instale as dependências:
    ```bash
    npm install
    ```

### Execução
Inicie o servidor de desenvolvimento do Expo:
```bash
npx expo start