# sms-e2e-verify

**Português (Brasil)** | [English](README.en.md)

Teste o fluxo de verificação por SMS da sua aplicação no GitHub Actions usando um número temporário.

> **Aviso:** este é um projeto independente e open source. **Não representamos o [numerovirtual.net](https://numerovirtual.net/)** e não temos vínculo, patrocínio ou endosso da empresa. O Número Virtual é um provedor de destaque de números virtuais que escolhemos para este projeto. Dúvidas sobre conta, saldo, cobrança ou reembolso devem ser tratadas diretamente com o provedor.

## Uso

Crie o secret `NUMERO_VIRTUAL_API_KEY` no repositório. Consulte o ID do serviço em `GET /api/v1/services`.

```yaml
- id: number
  uses: spacehubglobal/sms-e2e-verify@v1
  with:
    command: request
    api-key: ${{ secrets.NUMERO_VIRTUAL_API_KEY }}
    service-id: SEU_SERVICE_ID
    max-price: "6"

- name: Disparar o SMS
  run: npm run e2e:send-sms   # seu script
  env:
    PHONE: ${{ steps.number.outputs.phone }}

- id: sms
  uses: spacehubglobal/sms-e2e-verify@v1
  with:
    command: wait
    api-key: ${{ secrets.NUMERO_VIRTUAL_API_KEY }}
    order-id: ${{ steps.number.outputs.order-id }}

- name: Enviar o código
  run: npm run e2e:verify     # seu script
  env:
    PHONE: ${{ steps.number.outputs.phone }}
    OTP: ${{ steps.sms.outputs.code }}
```

Pedidos ainda aguardando SMS ao final do job são cancelados, e o provedor reembolsa o saldo. Cada execução que recebe um SMS tem custo.

## Entradas

| Entrada | Usada em | Padrão |
| --- | --- | --- |
| `command` (`request`, `wait`, `cancel`, `balance`) | todos | obrigatória |
| `api-key` | todos | obrigatória |
| `service-id` | request | obrigatória |
| `country` | request | `br` |
| `provider-id`, `max-price` | request | nenhum |
| `order-id` | wait, cancel | obrigatória |
| `timeout-seconds` | wait | `180` |
| `poll-interval` | wait | `5` |

Saídas: `order-id`, `phone`, `code`, `balance`.

## Uso aceitável

Teste somente aplicações suas ou que você tem autorização para testar. Não use para criar contas em massa nem para violar os termos de outros serviços. Não execute em pull requests não confiáveis.

## Licença

MIT
