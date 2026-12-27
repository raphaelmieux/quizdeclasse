// Backup opcional no Google Drive, numa pasta escondida que só este app enxerga.
// O pedido é só de "drive.appdata": não dá acesso a nome, e-mail, foto nem aos outros arquivos.
import { GOOGLE_CLIENT_ID } from './config.js';

const ESCOPO = 'https://www.googleapis.com/auth/drive.appdata';
const API = 'https://www.googleapis.com/drive/v3/files';
const ENVIO = 'https://www.googleapis.com/upload/drive/v3/files';
const NOME = 'quizdeclasse.json';
let token = null, vence = 0;

export const configurado = () => GOOGLE_CLIENT_ID !== '';
export const conectado = () => !!token && Date.now() < vence;

const carregar = () => new Promise((ok, falha) => {
  if (window.google?.accounts?.oauth2) return ok();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = ok;
  s.onerror = () => { s.remove(); falha(new Error('Sem internet para falar com o Google.')); };
  document.head.append(s);
});

export async function conectar() {
  if (conectado()) return;
  await carregar();
  await new Promise((ok, falha) => {
    window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: ESCOPO,
      callback: (r) => {
        if (r.error || !r.access_token) return falha(new Error('A permissão não foi dada.'));
        token = r.access_token;
        vence = Date.now() + (Number(r.expires_in) - 60) * 1000;
        ok();
      },
      error_callback: () => falha(new Error('A janela do Google foi fechada.')),
    }).requestAccessToken();
  });
}

async function pedir(url, opcoes = {}) {
  const r = await fetch(url, { ...opcoes, headers: { ...opcoes.headers, Authorization: `Bearer ${token}` } });
  if (r.status === 401) token = null;
  if (!r.ok) throw new Error('O Google não respondeu como esperado. Tente de novo mais tarde.');
  return r;
}

async function achar() {
  const r = await (await pedir(`${API}?spaces=appDataFolder&orderBy=modifiedTime%20desc&fields=files(id,name)`)).json();
  return r.files?.find((f) => f.name === NOME)?.id;
}

export async function baixar() {
  const id = await achar();
  if (!id) return null;
  const dados = await (await pedir(`${API}/${encodeURIComponent(id)}?alt=media`)).json();
  return dados && dados.v === 1 ? dados : null;
}

export async function salvar(estado) {
  let id = await achar();
  if (!id) {
    id = (await (await pedir(`${API}?fields=id`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: NOME, parents: ['appDataFolder'] }),
    })).json()).id;
  }
  await pedir(`${ENVIO}/${encodeURIComponent(id)}?uploadType=media`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(estado),
  });
}
