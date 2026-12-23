# Como relatar uma perda

Inclua um exemplo pequeno com dados fictícios. Use nomes como `loja-a` e `loja-b` para identificar os registros. Diga qual etapa alterou o valor e o que você esperava ler. Remova nomes de clientes, notas fiscais e respostas de serviços externos.

Ao alterar uma regra de comparação, acrescente um teste em que a regra detecta a perda e outro em que o valor é preservado. Rode `npm test` na pasta do projeto. Para conferir um exemplo específico de cálculo, informe a página do manual ou a lista de pesos usada na verificação.

Para comparar a API com o cálculo em Python 3.10 ou superior, rode `python tools/conferir.py`. O script monta 10.000 bases com letras e dígitos, confere a máscara e muda o último dígito de cada caso para verificar a rejeição.
