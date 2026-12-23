# Acompanhar o CNPJ do banco até o XML

O [exemplo em Python](../examples/fluxo.py) cria uma tabela SQLite em memória, inclui os registros, edita cada um, lê o CSV e monta um XML. Cada leitura gera uma etapa. Os arquivos de troca também ficam em memória.

Use Python 3.10 ou superior e Node.js 20 ou superior na pasta do projeto.

```sh
python examples/fluxo.py --falha | node bin/fiocnpj.js verificar -
```

O primeiro aviso aparece em **Edição no SQLite**. Antes do UPDATE, o exemplo remove as letras. As próximas leituras repetem o valor recebido. Corrigir o XML sozinho deixaria o erro no cadastro.

```sh
python examples/fluxo.py | node bin/fiocnpj.js verificar -
```

Desta vez, as quatro etapas passam. Para adaptar o exemplo, mantenha um campo de controle como `id` e substitua cada leitura pelo retorno da sua aplicação. Compare a inclusão e a edição separadamente. Se o banco reordenar as linhas, os identificadores continuam ligando cada leitura à sua origem.

## Encontrar restrições por posição

```sh
node bin/fiocnpj.js matriz
node examples/filial.js
```

Cada caso troca uma posição da base numérica por uma letra e recalcula os dois dígitos. O registro `p09-A` usa A na primeira posição da ordem do estabelecimento. O teste de exemplo exige quatro números entre as posições 9 e 12. Por isso ele recusa exatamente 4 × 26 registros.

A matriz cobre uma letra de cada vez. Ela deixa de fora combinações de letras, limites de tamanho de lote e regras de atribuição de números pela Receita. Os seis casos de `node bin/fiocnpj.js casos` incluem duas combinações que colidem quando o sistema remove as letras.

## Casos de referência

O [relato de edição no OCA](https://github.com/OCA/l10n-brazil/issues/4926) descreve uma diferença entre incluir e editar. Outro [relato sobre emissão](https://github.com/OCA/l10n-brazil/issues/4673) trata da validação em XML. São referências para montar cenários. O exemplo deste repositório usa uma aplicação fictícia e não reproduz as versões dos módulos mencionados.

Para comparar dois arquivos CSV prontos, o [ode-alfa](https://pypi.org/project/ode-alfa/) já oferece uma auditoria por chave. O FioCNPJ recebe várias etapas da mesma operação. Cada etapa é comparada à entrada original.
