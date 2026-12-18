/* =====================================================================
   Configuração da nuvem (Firebase / Google Cloud)
   ---------------------------------------------------------------------
   Enquanto estiver com "COLE_AQUI", o sistema funciona em MODO LOCAL
   (dados só no navegador). Para ativar a nuvem, siga o README e cole
   aqui os dados do seu projeto Firebase.

   Estes valores NÃO são segredos: o Google exige que fiquem no site.
   Quem protege os dados são as regras do arquivo firestore.rules
   (só e-mails autorizados leem e gravam).
   ===================================================================== */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC71mY_pTimFeGPvtz5kgffcxSz71DeFQo',
  authDomain: 'subinf-tjrr-painel.firebaseapp.com',
  projectId: 'subinf-tjrr-painel',
  storageBucket: 'subinf-tjrr-painel.firebasestorage.app',
  messagingSenderId: '352918722703',
  appId: '1:352918722703:web:623698b8d2694d055df8fa',
};

/* Opcional — caixa de entrada do Gmail na página inicial e no modo TV.
   ID do cliente OAuth (tipo "Aplicativo da Web") do mesmo projeto no
   Google Cloud. Veja o passo "Gmail" do README. */
const GMAIL_CLIENT_ID = '352918722703-tkh6o132h4laj7lhd2k4epsf9p90m5vh.apps.googleusercontent.com';
