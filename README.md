# FioCNPJ

O cadastro aceita o CNPJ. Você edita o telefone, salva e descobre que as letras do CNPJ sumiram.

O FioCNPJ compara o que entrou com o que saiu de cada etapa. Se duas empresas acabarem com o mesmo identificador, o relatório mostra quais registros se confundiram e onde a primeira mudança apareceu.

## Duas empresas, um valor

| Registro de teste | Na entrada | Depois de apagar tudo que não é dígito |
| --- | --- | --- |
| alfa-a | 12.ABC.345/01DE-35 | 123450135 |
| alfa-b | 12.AMC.345/01DE-35 | 123450135 |

O primeiro exemplo vem do manual da Receita. O segundo foi montado para este teste. Os dois passam no cálculo dos dígitos verificadores.

Na pasta do projeto, use Node.js 20 ou superior. Não precisa instalar dependências.

```sh
node bin/fiocnpj.js demo
```

O cadastro passa. A edição apaga as letras e o JSON repete o erro. A saída 1 indica que o teste encontrou a falha. Agora rode a mesma sequência preservando o campo como texto.

```sh
node bin/fiocnpj.js demo --corrigido
```

Os seis registros chegam intactos. Para ver o que acontece quando só a filial rejeita letras, execute `node examples/filial.js`. Esse filtro recusa 104 dos 312 casos.

## Verifique uma integração

Se seu sistema exporta JSON, copie [cadastro.json](examples/cadastro.json). Dê um identificador de teste a cada registro e mantenha esse identificador em todas as leituras. O CNPJ pode mudar durante o teste, então use outra chave para acompanhar a empresa.

```sh
node bin/fiocnpj.js verificar examples/cadastro.json --json
```

Em um teste JavaScript, você também pode acompanhar a operação diretamente. Neste exemplo, a etapa de gravação recebe os valores sem a máscara.

```js
import { canonical, samples, trace } from './src/index.js'

const report = await trace(samples(), [
  { name: 'formulário', run: rows => rows.map(r => ({ ...r, cnpj: canonical(r.cnpj) })) },
  { name: 'gravação', run: rows => JSON.parse(JSON.stringify(rows)) },
])

if (!report.ok) throw new Error('Confira a etapa ' + report.first)
```

Troque a função de gravação por uma chamada à base local de testes. Retorne os registros lidos depois de salvar. Comparar o mesmo objeto que você enviou esconderia erros na leitura.

## O que o resultado significa

A ferramenta aceita o CNPJ sem máscara ou com a pontuação padrão. Preserva zeros à esquerda e confere os dois dígitos. Um número com o cálculo correto pode nunca ter sido cadastrado. O FioCNPJ não consulta a Receita Federal nem emite documentos fiscais.

Use `npm test` para executar os testes. Os [exemplos com SQLite, CSV e XML](docs/integracao.md) usam apenas a biblioteca padrão do Python. A [referência da API](docs/api.md) explica o formato do relatório e as regras de comparação.

[Como contribuir](CONTRIBUTING.md) · [Licença MIT](LICENSE)
