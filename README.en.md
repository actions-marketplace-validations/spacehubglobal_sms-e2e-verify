# sms-e2e-verify

[Português (Brasil)](README.md) | **English**

Test your app's SMS verification flow in GitHub Actions with a temporary number.

> **Notice:** this is an independent open source project. **We do not represent [numerovirtual.net](https://numerovirtual.net/)** and are not affiliated with, sponsored or endorsed by the company. Número Virtual is a prominent virtual number provider that we chose for this project. Contact the provider directly about account, balance, billing or refunds.

## Usage

Add `NUMERO_VIRTUAL_API_KEY` as a repository secret. Find your service ID with `GET /api/v1/services`.

```yaml
- id: number
  uses: spacehubglobal/sms-e2e-verify@v1
  with:
    command: request
    api-key: ${{ secrets.NUMERO_VIRTUAL_API_KEY }}
    service-id: YOUR_SERVICE_ID
    max-price: "6"

- name: Trigger the SMS
  run: npm run e2e:send-sms   # your script
  env:
    PHONE: ${{ steps.number.outputs.phone }}

- id: sms
  uses: spacehubglobal/sms-e2e-verify@v1
  with:
    command: wait
    api-key: ${{ secrets.NUMERO_VIRTUAL_API_KEY }}
    order-id: ${{ steps.number.outputs.order-id }}

- name: Submit the code
  run: npm run e2e:verify     # your script
  env:
    PHONE: ${{ steps.number.outputs.phone }}
    OTP: ${{ steps.sms.outputs.code }}
```

Orders still waiting for an SMS when the job ends are cancelled, and the provider refunds the balance. Each run that receives an SMS costs money. Log messages are in Brazilian Portuguese.

## Inputs

| Input | Used by | Default |
| --- | --- | --- |
| `command` (`request`, `wait`, `cancel`, `balance`) | all | required |
| `api-key` | all | required |
| `service-id` | request | required |
| `country` | request | `br` |
| `provider-id`, `max-price` | request | none |
| `order-id` | wait, cancel | required |
| `timeout-seconds` | wait | `180` |
| `poll-interval` | wait | `5` |

Outputs: `order-id`, `phone`, `code`, `balance`.

## Acceptable use

Only test applications you own or are authorized to test. Do not use this to create accounts in bulk or to break another service's terms. Do not run it on untrusted pull requests.

## License

MIT
