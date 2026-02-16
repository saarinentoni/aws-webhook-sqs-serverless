const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

function mustHave(obj, key) {
  return obj && Object.prototype.hasOwnProperty.call(obj, key);
}

exports.handler = async (event) => {
  const tableName = process.env.TABLE_NAME;
  if (!tableName) {
    console.error("TABLE_NAME missing");
    throw new Error("TABLE_NAME missing");
  }

  const records = event?.Records || [];

  for (const r of records) {
    try {
      // SQS antaa body-stringin
      const body = r.body ? JSON.parse(r.body) : null;

      // Perusvalidointi: webhookHandler luo { receivedAt, payload, ... }
      if (!body || !mustHave(body, "receivedAt") || !mustHave(body, "payload")) {
        throw new Error("Invalid message shape: missing receivedAt or payload");
      }

      const nowIso = new Date().toISOString();
      const pk = `EVENT#${r.messageId}`; // uniikki per SQS-viesti
      const sk = `PROCESSED#${nowIso}`;

      // TTL 7 päivää eteenpäin (sekunteina)
      const ttlSeconds = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;

      const item = {
        pk,
        sk,
        messageId: r.messageId,
        receivedAt: body.receivedAt,
        processedAt: nowIso,
        payload: body.payload,
        sourcePath: body.path || null,
        requestId: body.requestId || null,
        ttl: ttlSeconds,
      };

      await ddb.send(
        new PutCommand({
          TableName: tableName,
          Item: item,
        })
      );

      console.log("Saved processed event:", { pk, sk });
    } catch (err) {
      console.error("processor failed for record:", r?.messageId, err);
      // tärkeä: heitto -> SQS retry -> lopulta DLQ
      throw err;
    }
  }

  return { ok: true, processed: records.length };
};
