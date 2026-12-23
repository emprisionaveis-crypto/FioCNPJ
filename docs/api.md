# Referência

## Dados de entrada

`audit({ initial, steps })` compara leituras já feitas. Cada registro contém `id` e `cnpj`. Use uma string curta e fictícia para o id. Em `initial`, todos os valores precisam passar na validação. Cada item de `steps` contém `name` e `rows`. Consulte o [arquivo completo](../examples/cadastro.json).

`trace(initial, stages)` chama os adaptadores na ordem recebida. Cada etapa tem `name` e uma função `run(rows)` que devolve uma lista ou uma promessa de lista. O primeiro adaptador recebe cópias de id e cnpj. Os seguintes recebem a saída anterior. Uma exceção interrompe a execução. A causa original fica em `error.cause`.

Os nomes das etapas e os ids dentro de cada leitura devem ser únicos. A mesma empresa em dois registros de controle pode ter o mesmo CNPJ. A colisão só aparece quando os valores originais eram diferentes.

## Resultado

O relatório contém `ok`, `first`, `count`, `steps` e `version`. Uma recuperação posterior não apaga um erro anterior. A lista `issues` de cada etapa associa um código aos ids afetados.

| Código | O que a leitura mostrou |
| --- | --- |
| letters, zero | Sobraram só os dígitos ou faltam zeros à esquerda. |
| collision | Valores distintos chegaram ao mesmo resultado. Campos vazios são tratados à parte. |
| substitution | Outro CNPJ com dígitos válidos apareceu no registro. |
| type, empty | O valor deixou de ser texto ou ficou vazio. |
| case, mask, digits, changed | Mudaram as maiúsculas, a pontuação, os dígitos de controle ou outro trecho. |
| missing, extra | Faltou um registro ou surgiu um id novo. |

O relatório inclui nomes de etapa e ids. Mantenha dados reais fora desses campos. Os comandos `casos` e `matriz` imprimem os valores de teste completos. O programa não grava os relatórios em disco.

O comando `verificar` aceita o caminho de um JSON UTF-8 ou `-` para ler a entrada padrão. Use `--json` na automação. Saída 0 indica preservação, 1 indica diferença e 2 indica erro de uso ou de leitura.

## Regras para o CNPJ

- `canonical(valor)` devolve texto com 14 posições ou `null`. As 12 primeiras aceitam 0 a 9 e A a Z. As duas últimas exigem dígitos.
- A máscara aceita é `XX.XXX.XXX/XXXX-99`. Espaços, minúsculas, letras fora de A a Z e separadores em posições incorretas ficam de fora. O valor composto só de zeros é recusado.
- `checkDigits(base)` recebe 12 caracteres sem máscara e devolve dois dígitos como texto. O valor de cada caractere é o código ASCII menos 48. Os pesos vão de 2 a 9 da direita para a esquerda. Repita o cálculo com o primeiro dígito anexado.
- `formatCnpj(valor)` aplica a máscara ou lança um erro. `samples()` e `positionCases()` geram registros de controle.

O [manual de cálculo da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj/manual-dv-cnpj.pdf/%40%40download/file) mostra o exemplo que termina em 35. As [perguntas e respostas da Receita](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/cnpj/cnpj-alfanumerico.pdf) explicam a estrutura dos identificadores.
