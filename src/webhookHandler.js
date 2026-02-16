const { SQSClient, SendMessageCommand } = require("@aws-sdk/client-sqs");

const sqs = new SQSClient({});

function json(statusCode, bodyObj) {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(bodyObj),
  };
}

exports.handler = async (event) => {
  try {
    const queueUrl = process.env.QUEUE_URL;
    if (!queueUrl) return json(500, { error: "QUEUE_URL missing" });

    // API Gateway event.body on yleensä string
    const rawBody = event && event.body ? event.body : "{}";

    // Yritetään parsea JSONiksi; jos ei onnistu, talletetaan raw-stringinä
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      payload = { raw: rawBody };
    }

    const message = {
      receivedAt: new Date().toISOString(),
      path: event?.path,
      requestId: event?.requestContext?.requestId,
      payload,
    };

    await sqs.send(
      new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify(message),
      })
    );

    return json(200, { ok: true });
  } catch (err) {
    console.error("webhookHandler error:", err);
    return json(500, { ok: false, error: "internal_error" });
  }
};
