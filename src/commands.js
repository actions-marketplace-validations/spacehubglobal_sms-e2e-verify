import { api, input, mask, warn, setOutput, saveState, sleep, orderPath } from './api.js';

async function request() {
  const serviceId = Number(input('service-id'));
  const country = input('country') || 'br';
  if (!Number.isInteger(serviceId) || serviceId <= 0) throw new Error('service-id é obrigatório');
  if (!/^[a-z]{2}$/i.test(country)) throw new Error('country deve ser um código de duas letras');

  let providerId = input('provider-id') ? Number(input('provider-id')) : undefined;
  if (input('max-price')) {
    const max = Number(input('max-price'));
    if (!(max > 0)) throw new Error('max-price deve ser um número positivo');
    const { prices } = await api(`/services/${serviceId}/countries/${country}/prices`);
    const best = prices
      .filter((p) => p.count > 0 && p.price <= max && (!providerId || p.providerId === providerId))
      .sort((a, b) => a.price - b.price)[0];
    if (!best) throw new Error(`Nenhum número disponível até ${max} BRL`);
    providerId = best.providerId;
  }

  const { order } = await api('/purchase', {
    method: 'POST',
    body: { serviceId, country, providerId },
  });
  // Salva primeiro, para o post step poder reembolsar se algo falhar depois.
  saveState('order_id', order.id);
  mask(order.phone);
  mask(order.phone.replace(/^\+/, ''));
  setOutput('order-id', order.id);
  setOutput('phone', order.phone);
  console.log(`Pedido ${order.id} criado (${order.price} ${order.currency})`);
}

async function wait() {
  const path = orderPath(input('order-id'));
  const timeout = Number(input('timeout-seconds') || 180);
  const interval = Math.max(5, Number(input('poll-interval') || 5));
  if (!(timeout > 0) || !Number.isFinite(interval)) throw new Error('timeout-seconds ou poll-interval inválido');

  const end = Date.now() + timeout * 1000;
  while (true) {
    const { order } = await api(`${path}/status`);
    if (order.status === 'received') {
      if (!order.sms_code) throw new Error('SMS recebido, mas nenhum código foi extraído');
      mask(order.sms_code);
      setOutput('code', order.sms_code);
      console.log('Código de verificação recebido');
      return;
    }
    if (order.status !== 'waiting') throw new Error(`Status do pedido: ${order.status}`);
    if (Date.now() >= end) throw new Error(`Nenhum SMS em ${timeout} segundos`);
    await sleep(interval * 1000);
  }
}

export async function cancel(id) {
  await api(`${orderPath(id)}/cancel`, { method: 'POST' });
  console.log(`Pedido ${id} cancelado e reembolsado`);
}

async function balance() {
  const data = await api('/balance');
  setOutput('balance', data.balance);
  console.log(`Saldo: ${data.balance} ${data.currency}`);
}

export async function run() {
  mask(input('api-key'));
  const commands = { request, wait, cancel: () => cancel(input('order-id')), balance };
  const name = input('command');
  if (!Object.hasOwn(commands, name)) throw new Error('command deve ser request, wait, cancel ou balance');
  await commands[name]();
}

export async function cleanup() {
  const id = process.env.STATE_order_id;
  if (!id) return;
  try {
    const { order } = await api(`${orderPath(id)}/status`);
    if (order.status === 'waiting') await cancel(id);
  } catch (e) {
    warn(`Não foi possível limpar o pedido ${id}: ${e.message}`);
  }
}
