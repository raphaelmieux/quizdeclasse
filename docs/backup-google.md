# Ligar o backup no Google

O jogo funciona sem isto. O backup só serve para recuperar o progresso ao trocar de aparelho.

O pedido feito ao Google é apenas o `drive.appdata`: uma pasta escondida que só este app enxerga. Ele não recebe nome, e-mail, foto nem acesso aos outros arquivos.

O nome dos botões do Google pode mudar com o tempo.

1. Entre em <https://console.cloud.google.com> com a conta que vai cuidar do app e crie um projeto chamado `Quiz de Classe`.
2. Em **APIs e serviços > Biblioteca**, procure **Google Drive API** e ative.
3. Abra a **Tela de permissão OAuth** (Google Auth Platform). Escolha público **Externo**, dê o nome `Quiz de Classe` e informe um e-mail de contato.
4. Em **Acesso a dados**, adicione o escopo `https://www.googleapis.com/auth/drive.appdata`.
5. Em **Clientes**, crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**. Em **Origens JavaScript autorizadas**, coloque `https://raphaelmieux.github.io`, sem barra no fim.
6. Copie o código que termina em `.apps.googleusercontent.com` e cole em `js/config.js`, em `GOOGLE_CLIENT_ID`. Esse código é público por natureza. A "chave secreta" do cliente não é usada: nunca a coloque aqui.
7. Enquanto o app estiver em teste, só entram as contas cadastradas como testadoras. Para abrir a todos, use **Publicar app**.

Contas Google de crianças gerenciadas pelos pais (Family Link) podem pedir a autorização de um responsável ou não permitir o acesso. Nesse caso, o jogo segue funcionando sem o backup.
