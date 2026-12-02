
const { JWT } = require("google-auth-library");
const fetch = require("node-fetch");
require("dotenv").config();

const serviceAccount = {
  project_id: process.env.GOOGLE_PROJECT_ID,
  client_email: process.env.GOOGLE_CLIENT_EMAIL,
  private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
};

const SCOPES = ["https://www.googleapis.com/auth/firebase.messaging"];
const PROJECT_ID = serviceAccount.project_id;

async function getAccessToken() {
  const client = new JWT({
    email: serviceAccount.client_email,
    key: serviceAccount.private_key,
    scopes: SCOPES,
  });

  const tokens = await client.authorize();
  return tokens.access_token;
}

async function sendNotification(tokens, notification) {
  // Aceptar tanto un token como un arreglo de tokens.
  const tokenList = Array.isArray(tokens) ? tokens : [tokens];

  // Eliminar valores vacíos y duplicados.
  const uniqueTokens = [...new Set(tokenList.filter(Boolean))];

  if (uniqueTokens.length === 0) {
    console.log("No hay tokens FCM para enviar la notificación.");
    return [];
  }

  const accessToken = await getAccessToken();

  const results = await Promise.all(
    uniqueTokens.map(async (token) => {
      const res = await fetch(
        `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: {
              token,
              notification,
              webpush: {
                notification: {
                  title: notification.title,
                  body: notification.body,
                  icon: "/icons/icon-192.png",
                },
              },
            },
          }),
        }
      );

      const data = await res.json();

      console.log("Respuesta FCM:", res.status, data);

      return {
        success: res.ok,
        token,
        data,
      };
    })
  );

  return results;
}

module.exports = { sendNotification };
