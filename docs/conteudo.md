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

- Nível: 1 fácil, 2 médio, 3 difícil.
- A primeira alternativa é sempre a certa. O jogo embaralha.
- Para usar uma fonte diferente da fonte da lição, acrescente ` :: fonte` no fim.
- Se a pergunta cita palavras da NVI, ponha `{NVI}` depois da referência.
- Use `____` para uma lacuna.
- Mudar o enunciado faz o jogo tratar a pergunta como nova para quem já respondeu.
