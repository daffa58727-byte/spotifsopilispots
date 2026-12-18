'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxExports = {};
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function progressBar(percent, size = 10) {
  const filled = Math.round((percent / 100) * size);
  return `${'▰'.repeat(filled)}${'▱'.repeat(Math.max(0, size - filled))}`;
}

async function runMenuLoading(sock, chat, title = 'menu') {
  const sendRaw = typeof sock.__rawSend === 'function' ? sock.__rawSend : sock.sendMessage.bind(sock);
  const brand = String(global.botname || 'The Daxx Life').toUpperCase();
  const steps = [20, 60, 100];
  const first = await sendRaw(chat, {
    text: `♦️ *${brand}*\n[${progressBar(20, 5)}] 20% • _Menyiapkan ${title}..._`,
  });
  const key = first?.key;
  if (!key) return;

  for (const percent of steps.slice(1)) {
    await delay(300);
    await sendRaw(chat, {
      text: `♦️ *${brand}*\n[${progressBar(percent, 5)}] ${percent}% • _${percent === 100 ? 'Siap ✓' : `Menyiapkan ${title}...`}_`,
      edit: key,
    });
  }

  await delay(300);
  try {
    await sendRaw(chat, { delete: key });
  } catch (e) {}
}

Object.defineProperty(__vxExports, "runMenuLoading", { enumerable: true, get: () => runMenuLoading });
Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
