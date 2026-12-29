# Como escrever perguntas

Cada linha começa com uma letra que diz o que ela é. As partes são separadas por ` :: `.

| Começo | O que é | Formato |
|---|---|---|
| `T` | Trecho | `T id \| nome \| paisagem \| distintivo \| ícone` |
| `L` | Lição | `L id \| nome \| requisito \| fonte` |
| `SEG` | Marca a lição como segurança: nunca entra no relógio | sozinho na linha |
| `A` | Cartão que ensina | `A título :: texto` |
| `N` | Versículo da NVI, palavra por palavra | `N referência :: texto` |
| `?` | Escolha | `? nível pergunta :: certa \| errada \| errada \| errada :: explicação` |
| `V` | Certo ou errado | `V nível frase :: V :: explicação` (ou `F`) |
| `O` | Colocar em ordem | `O nível pergunta :: a > b > c :: explicação` |
| `P` | Ligar pares | `P nível pergunta :: a = b \| c = d :: explicação` |
| `Q` | Pistas | `Q nível pergunta :: pista / pista :: certa \| errada \| errada \| errada :: explicação` |

Uma sequência tem de 3 a 8 itens e não pula nenhum no meio. Se a lista é maior (doze pedras, dez pragas), divida em partes seguidas e diga no enunciado qual parte é.

Sequências de livros da Bíblia usam livros vizinhos na ordem dos 66, com todos os volumes (1 Samuel > 2 Samuel > 1 Reis). O montador recusa as que pulam algum.

- Nível: 1 fácil, 2 médio, 3 difícil.
- A primeira alternativa é sempre a certa. O jogo embaralha.
- As quatro alternativas precisam ter tamanho parecido. O `montar.py` recusa a pergunta em que a certa é bem mais comprida.
- Cada enunciado precisa ser entendido sozinho: diga de quem, de que história ou de que livro ele fala. A criança pode encontrá-lo numa revisão, longe da lição.
- O `montar.py` recusa um enunciado igual a outro, em qualquer classe, e avisa quantos pares são parecidos. Para ver os pares: `python3 tools/montar.py --parecidas`.
- Para usar uma fonte diferente da fonte da lição, acrescente ` :: fonte` no fim.
- Se a pergunta cita palavras da NVI, ponha `{NVI}` depois da referência.
- Use `____` para uma lacuna.
- Mudar o enunciado faz o jogo tratar a pergunta como nova para quem já respondeu. Para melhorar o texto sem apagar o progresso, ponha o código antigo no fim da pergunta: `{id:abc123}`. Use só quando a resposta continua a mesma.

## Dizer de que se trata

A pergunta precisa fazer sentido sozinha, porque também aparece nos desafios e na revisão. Diga quem é a pessoa, que história é e de que livro se fala.

Toda lição tem uma linha em `conteudo/contexto.txt`: `id | assunto em até 70 letras | apresentação`. O assunto aparece numa placa acima da pergunta. Quando a lição é sobre um livro, a apresentação (`@chave parte do livro`) abre a lição num cartão. O `montar.py` recusa lição sem assunto e assunto que entrega a resposta.
