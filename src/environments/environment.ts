import { SITE_URL } from '../site-url.mjs';

let production = true;

export const environment = {
  siteUrl: SITE_URL,
  apiUrl: production ? 'https://visual-klarrisa-fullap-76a3b552.koyeb.app/api' : 'http://localhost:8080/api'
};
