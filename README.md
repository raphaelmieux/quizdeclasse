# Quiz de Classe

Jogo de perguntas para Desbravadores estudarem o cartão da classe. É um site estático, sem cadastro, que funciona no celular e também sem internet depois da primeira visita.

## O que já tem

- Amigo: 11 trechos, 41 lições e 310 perguntas
- Amigo da Natureza: 2 trechos, 8 lições e 57 perguntas
- Companheiro: 13 trechos, 57 lições e 431 perguntas
- Companheiro de Excursionismo: 3 trechos, 13 lições e 96 perguntas
- Pesquisador: 13 trechos, 56 lições e 441 perguntas
- Pesquisador de Campo e Bosque: 4 trechos, 18 lições e 133 perguntas
- Pioneiro: 16 trechos, 66 lições e 534 perguntas
- Pioneiro de Novas Fronteiras: 5 trechos, 22 lições e 153 perguntas
- Excursionista: 17 trechos, 67 lições e 523 perguntas
- Excursionista na Mata: 5 trechos, 22 lições e 166 perguntas
- Guia: 19 trechos, 85 lições e 680 perguntas
- Guia de Exploração: 5 trechos, 20 lições e 160 perguntas

Todas as doze classes estão prontas.

## Como funciona

- Cada lição começa retomando duas perguntas do mesmo grupo (menos a primeira do grupo), ensina em cartões curtos e depois pergunta.
- As revisões e o desafio só usam perguntas do próprio grupo. O que é de grupos anteriores volta na revisão do dia, na Fogueira.
- Pergunta errada volta na mesma lição, em outro formato, e de novo no dia seguinte.
- Pergunta certa volta em 3, 7, 14, 30 e 60 dias.
- O relógio só aparece no desafio do fim de cada trecho. Assuntos de segurança ficam fora dele.
- Cada lição acontece na mesma paisagem do mapa.
- As respostas erradas voltam no fim da fase, e ninguém sai sem corrigir. Se a página fechar antes, a correção espera na próxima vez.
- Acertos seguidos formam um combo, que atravessa lições, revisões, desafios e dias até o próximo erro. Ele é comemorado em 3, 5, 8, 10, 15 e 20, e depois a cada 10.
- Quem termina todas as fases de uma classe ganha um certificado em imagem. O código é calculado do nome, do clube e da classe (`js/certificado.js`): a mesma pessoa recebe sempre o mesmo. O primeiro nome confirmado vale para todas as classes. O QR code da imagem (`js/qr.js`) abre a conferência com os dados depois do `#` do endereço, que o navegador não envia ao site; por isso a ordem de `CLASSES` em `js/config.js` não deve mudar. É conferência, não segurança: o site não tem servidor.
- O botão com o alto-falante lê a pergunta, as respostas e a explicação com a voz do próprio aparelho. No desafio, o relógio espera a leitura.
- Em Ajustes, a página do instrutor mostra as lições que mais precisam de reforço. Os dados não saem do aparelho.
- O jogo abre em tela cheia depois da tela de início, onde o navegador permite. Um botão em cada tela entra e sai da tela cheia, e Ajustes desliga a abertura automática.
- Três trilhas de fundo se revezam, e cada visita começa com uma diferente da última. Em Ajustes dá para escolher uma só ou desligar a música e manter os efeitos.
- O progresso fica no navegador. O backup no Google é opcional: veja [docs/backup-google.md](docs/backup-google.md).

## Publicar no GitHub Pages

Em **Settings > Pages**, escolha **Deploy from a branch**, depois `main` e `/ (root)`.

## Mudar as perguntas

Edite os arquivos em `conteudo/` e rode:

```bash
python3 tools/montar.py
```

O formato está em [docs/conteudo.md](docs/conteudo.md). Ao publicar uma nova classe, acrescente o arquivo em `tools/montar.py`, marque `pronta: true` em `js/config.js` e inclua o JSON em `sw.js`.

## Testar

```bash
node --test tests/*.mjs
```

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

## Direitos

- Textos bíblicos: Bíblia Sagrada, Nova Versão Internacional, NVI, © Biblica, Inc. Citados em pequena quantidade, com referência; o montador conta os versículos e para se passar de 500 ou de 25% do conteúdo.
- As perguntas são originais. Os textos integrais dos livros e dos cadernos não estão neste repositório e não devem ser incluídos.
- Fontes Jersey 15 e Press Start 2P: SIL Open Font License, em `fonts/`.
- Trilhas de fundo (`audio/trilha.mp3`, `trilha-2.mp3` e `trilha-3.mp3`): temas originais gerados com o ElevenLabs Music. Não usam a melodia do Hino dos Desbravadores. Os efeitos gravados em `audio/` também vêm do ElevenLabs.
- Projeto independente, sem vínculo oficial com o Clube de Desbravadores. Não usa os emblemas oficiais.

## Arte

As figuras isométricas são desenhos próprios, gerados por código. `tools/modelos.py` descreve os objetos, `tools/iso.py` os transforma em pixels e `python3 tools/arte.py` (precisa de `numpy` e `Pillow`) grava `img/`, `js/sprites.js`, `css/arte.css` e os ícones do app. `python3 tools/simbolos.py` grava os símbolos das trilhas em `js/simbolos.js`.

As animações (vento, água, fogo, aves) são quadros lado a lado na mesma folha, tocados por CSS em `css/app.css`. Só se move o que está na tela, e nada se move quando o aparelho pede menos movimento.

### Padrão visual

Vale para tudo o que for criado daqui em diante:

- visão isométrica 2:1, aconchegante e fofa, com desenhos próprios;
- degradê pontilhado, luz de um lado e sombra no chão;
- todo cenário novo ganha vida com movimentos pequenos e calmos (vento, água, fogo, bichos), em quadros de pixel art;
- o movimento nunca cobre textos nem botões, pausa quando sai da tela e respeita o pedido de menos movimento do aparelho.
